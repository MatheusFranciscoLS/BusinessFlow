import { z } from "zod";
import prisma from "../config/prisma.js";

// Pedido de documentos ao cliente: o escritório lista o que precisa receber numa competência
// e acompanha quem ainda não enviou. Toda consulta filtra por companyId.

export const ITEM_STATUS = ["PENDENTE", "RECEBIDO", "DISPENSADO"];

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const label = z.string().trim().min(1, "Descreva o documento pedido.").max(120, "Descrição longa demais (máximo 120 letras).");

const createSchema = z.object({
  clientId: z.string().min(1, "Escolha o cliente."),
  reference: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência inválida. Use o formato 2026-11."),
  dueDate: z.coerce.date({ message: "Prazo inválido." }).optional().nullable(),
  note: z.string().trim().max(300, "Observação longa demais.").optional().nullable(),
  items: z.array(label).min(1, "Peça pelo menos um documento.").max(20, "No máximo 20 documentos por pedido."),
});

const utcDay = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) throw fail(result.error.issues[0].message);
  return result.data;
}

// Situação do pedido: completo (nada pendente), atrasado (pendente e prazo vencido) ou pendente.
export function requestState(items, dueDate, now = new Date()) {
  const pending = items.filter((i) => i.status === "PENDENTE").length;
  if (pending === 0) return "completo";
  return dueDate && dueDate < utcDay(now) ? "atrasado" : "pendente";
}

export function summarize(items) {
  const counted = items.filter((i) => i.status !== "DISPENSADO");
  return { total: counted.length, received: counted.filter((i) => i.status === "RECEBIDO").length, pending: counted.filter((i) => i.status === "PENDENTE").length };
}

// Pedidos da competência, quem ainda não tem pedido, e o estado de cada um.
export async function list(companyId, reference, now = new Date()) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(reference))) throw fail("Competência inválida. Use o formato 2026-11.");

  const [requests, clients] = await Promise.all([
    prisma.documentRequest.findMany({
      where: { companyId, reference },
      include: {
        client: { select: { id: true, fullName: true } },
        items: { orderBy: { createdAt: "asc" }, select: { id: true, label: true, status: true, receivedAt: true, document: { select: { id: true, name: true } } } },
      },
    }),
    prisma.client.findMany({ where: { companyId, status: { in: ["ATIVO", "INADIMPLENTE"] } }, select: { id: true, fullName: true }, orderBy: { fullName: "asc" } }),
  ]);

  const withRequest = new Set(requests.map((r) => r.clientId));
  const rank = { atrasado: 0, pendente: 1, completo: 2 };
  const rows = requests
    .map((r) => ({ ...r, state: requestState(r.items, r.dueDate, now), progress: summarize(r.items) }))
    .sort((a, b) => rank[a.state] - rank[b.state] || a.client.fullName.localeCompare(b.client.fullName));

  return { reference, requests: rows, clientsWithoutRequest: clients.filter((c) => !withRequest.has(c.id)) };
}

export async function create(companyId, input) {
  const data = parse(createSchema, input);
  const client = await prisma.client.findFirst({ where: { id: data.clientId, companyId }, select: { id: true, fullName: true } });
  if (!client) throw fail("Cliente não encontrado.", 404);

  try {
    const request = await prisma.documentRequest.create({
      data: {
        reference: data.reference,
        dueDate: data.dueDate ?? null,
        note: data.note || null,
        clientId: client.id,
        companyId,
        items: { create: data.items.map((text) => ({ label: text, companyId })) },
      },
      include: { items: true },
    });
    return { request, client };
  } catch (err) {
    if (err.code === "P2002") throw fail("Já existe um pedido deste cliente para essa competência. Adicione os itens nele.", 409);
    throw err;
  }
}

export async function addItems(companyId, requestId, labels) {
  const request = await prisma.documentRequest.findFirst({ where: { id: requestId, companyId }, include: { _count: { select: { items: true } } } });
  if (!request) throw fail("Pedido não encontrado.", 404);
  const items = parse(z.array(label).min(1, "Informe o documento.").max(20), labels);
  if (request._count.items + items.length > 20) throw fail("No máximo 20 documentos por pedido.");

  await prisma.documentRequestItem.createMany({ data: items.map((text) => ({ label: text, requestId, companyId })) });
  return request;
}

// O escritório muda o estado de um item: marca como recebido (por e-mail, por exemplo),
// dispensa ou reabre. O que o cliente envia pelo portal é tratado em receiveUpload.
export async function setItemStatus(companyId, itemId, status) {
  if (!ITEM_STATUS.includes(status)) throw fail("Situação inválida. Use PENDENTE, RECEBIDO ou DISPENSADO.");
  const item = await prisma.documentRequestItem.findFirst({ where: { id: itemId, companyId } });
  if (!item) throw fail("Item não encontrado.", 404);

  return prisma.documentRequestItem.update({
    where: { id: item.id },
    data: {
      status,
      receivedAt: status === "RECEBIDO" ? item.receivedAt ?? new Date() : null,
      documentId: status === "RECEBIDO" ? item.documentId : null,
    },
    include: { request: { select: { clientId: true, reference: true, client: { select: { fullName: true } } } } },
  });
}

export async function remove(companyId, requestId) {
  const request = await prisma.documentRequest.findFirst({ where: { id: requestId, companyId }, include: { client: { select: { fullName: true } } } });
  if (!request) throw fail("Pedido não encontrado.", 404);
  await prisma.documentRequest.delete({ where: { id: request.id } });
  return request;
}

// ---------- portal do cliente ----------

// Pedidos em aberto do cliente (só o dele): os itens pendentes e os já recebidos, sem os dispensados.
export async function pendingForClient(companyId, clientId) {
  const requests = await prisma.documentRequest.findMany({
    where: { companyId, clientId, items: { some: { status: "PENDENTE" } } },
    select: {
      id: true,
      reference: true,
      dueDate: true,
      note: true,
      items: { where: { status: { not: "DISPENSADO" } }, orderBy: { createdAt: "asc" }, select: { id: true, label: true, status: true } },
    },
    orderBy: { reference: "desc" },
  });
  return requests;
}

// O item que o cliente quer atender com o envio: precisa ser dele, da empresa e ainda pendente.
export function findPendingItemForClient(companyId, clientId, itemId) {
  return prisma.documentRequestItem.findFirst({
    where: { id: itemId, companyId, status: "PENDENTE", request: { clientId } },
    include: { request: { select: { reference: true } } },
  });
}

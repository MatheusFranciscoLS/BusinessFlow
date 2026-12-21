import { describe, it, expect, beforeAll } from "vitest";
import { api, prisma, resetDatabase, createOffice, createPortalUser, authHeaders } from "./helpers.js";
import { competence } from "../src/services/home.service.js";
import { requestState } from "../src/services/documentRequest.service.js";

let a, b, portalA, portalB, ownerA, ownerB, asPortalA, asPortalB;

const NEW = { reference: "2026-11", dueDate: "2026-12-05", items: ["Extrato bancário", "Notas fiscais de saída"] };
const create = (headers, body) => api().post("/api/document-requests").set(headers).send(body);
const upload = (headers, itemId, filename = "extrato.pdf") => {
  const req = api().post("/api/portal/documents").set(headers);
  if (itemId) req.field("requestItemId", itemId);
  return req.attach("file", Buffer.from("conteúdo"), filename);
};

beforeAll(async () => {
  await resetDatabase();
  a = await createOffice("DOCA");
  b = await createOffice("DOCB");
  portalA = await createPortalUser(a.company, a.client);
  portalB = await createPortalUser(b.company, b.client);
  ownerA = authHeaders(a.admin, a.company.id);
  ownerB = authHeaders(b.admin, b.company.id);
  asPortalA = authHeaders(portalA);
  asPortalB = authHeaders(portalB);
});

describe("criar o pedido", () => {
  it("o gestor pede documentos de uma competência a um cliente", async () => {
    const res = await create(ownerA, { clientId: a.client.id, ...NEW, note: "Até dia 5, por favor" });

    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items.every((i) => i.status === "PENDENTE" && i.companyId === a.company.id)).toBe(true);
  });

  it("um pedido por cliente e competência", async () => {
    const res = await create(ownerA, { clientId: a.client.id, ...NEW });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/Já existe um pedido/);
  });

  it("recusa dados inválidos (competência, itens vazios ou demais, nome longo)", async () => {
    const bad = (body) => create(ownerA, { clientId: a.client.id, ...NEW, reference: "2026-12", ...body });
    const results = await Promise.all([
      bad({ reference: "2026-13" }),
      bad({ items: [] }),
      bad({ items: Array.from({ length: 21 }, (_, i) => `Item ${i}`) }),
      bad({ items: ["   "] }),
      bad({ items: ["x".repeat(121)] }),
      bad({ dueDate: "ontem" }),
    ]);
    expect(results.map((r) => r.status)).toEqual([400, 400, 400, 400, 400, 400]);
  });

  it("não pede a cliente de outra empresa", async () => {
    const res = await create(ownerA, { clientId: b.client.id, ...NEW, reference: "2026-10" });
    expect(res.status).toBe(404);
    expect(await prisma.documentRequest.count({ where: { clientId: b.client.id } })).toBe(0);
  });
});

describe("visão do escritório: quem não enviou", () => {
  it("lista o pedido com o andamento e quem ainda não tem pedido", async () => {
    const res = await api().get("/api/document-requests?reference=2026-11").set(ownerA);

    expect(res.status).toBe(200);
    expect(res.body.requests).toHaveLength(1);
    expect(res.body.requests[0]).toMatchObject({ client: { id: a.client.id }, progress: { total: 2, received: 0, pending: 2 } });
    expect(res.body.clientsWithoutRequest).toEqual([]);
    const other = await api().get("/api/document-requests?reference=2026-10").set(ownerA);
    expect(other.body.clientsWithoutRequest.map((c) => c.id)).toEqual([a.client.id]);
  });

  it("o estado do pedido: pendente, atrasado (prazo vencido) ou completo", () => {
    const now = new Date(Date.UTC(2026, 11, 10, 15));
    const pending = [{ status: "PENDENTE" }, { status: "RECEBIDO" }];
    expect(requestState(pending, new Date(Date.UTC(2026, 11, 20)), now)).toBe("pendente");
    expect(requestState(pending, new Date(Date.UTC(2026, 11, 5)), now)).toBe("atrasado");
    expect(requestState(pending, null, now)).toBe("pendente");
    expect(requestState([{ status: "RECEBIDO" }, { status: "DISPENSADO" }], new Date(Date.UTC(2026, 11, 5)), now)).toBe("completo");
  });

  it("competência inválida é recusada", async () => {
    expect((await api().get("/api/document-requests?reference=novembro").set(ownerA)).status).toBe(400);
  });
});

describe("portal: pendências e envio ligado ao item", () => {
  it("o cliente vê só os pedidos dele", async () => {
    const mine = await api().get("/api/portal/pending").set(asPortalA);
    const theirs = await api().get("/api/portal/pending").set(asPortalB);

    expect(mine.body.documentRequests).toHaveLength(1);
    expect(mine.body.documentRequests[0].items.map((i) => i.label)).toEqual(["Extrato bancário", "Notas fiscais de saída"]);
    expect(theirs.body.documentRequests).toEqual([]);
  });

  it("enviar o arquivo marca o item como recebido e guarda o documento", async () => {
    const [item] = await prisma.documentRequestItem.findMany({ where: { companyId: a.company.id }, orderBy: { createdAt: "asc" } });

    const res = await upload(asPortalA, item.id);

    expect(res.status).toBe(201);
    expect(res.body.name).toContain("Extrato bancário");
    const updated = await prisma.documentRequestItem.findUnique({ where: { id: item.id } });
    expect(updated).toMatchObject({ status: "RECEBIDO", documentId: res.body.id });
    expect(updated.receivedAt).toBeInstanceOf(Date);
  });

  it("o mesmo item não recebe um segundo envio", async () => {
    const received = await prisma.documentRequestItem.findFirst({ where: { companyId: a.company.id, status: "RECEBIDO" } });
    const before = await prisma.document.count({ where: { companyId: a.company.id } });

    const res = await upload(asPortalA, received.id);

    expect(res.status).toBe(404);
    expect(await prisma.document.count({ where: { companyId: a.company.id } })).toBe(before);
  });

  it("um cliente não atende o item de outro cliente nem de outra empresa", async () => {
    const pendingItem = await prisma.documentRequestItem.findFirst({ where: { companyId: a.company.id, status: "PENDENTE" } });

    const crossCompany = await upload(asPortalB, pendingItem.id);

    expect(crossCompany.status).toBe(404);
    expect((await prisma.documentRequestItem.findUnique({ where: { id: pendingItem.id } })).status).toBe("PENDENTE");

    const sameCompanyOther = await prisma.client.create({ data: { fullName: "Outro cliente da A", email: "outro-a@teste.local", companyId: a.company.id } });
    const otherPortal = await createPortalUser(a.company, sameCompanyOther);
    const sameCompany = await upload(authHeaders(otherPortal), pendingItem.id);
    expect(sameCompany.status).toBe(404);
  });

  it("envio comum, sem item, continua funcionando", async () => {
    const res = await upload(asPortalA, null, "avulso.pdf");
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("avulso.pdf");
  });
});

describe("o escritório acompanha e ajusta", () => {
  it("o andamento sobe com o recebimento e o item dispensado sai da conta", async () => {
    const pendingItem = await prisma.documentRequestItem.findFirst({ where: { companyId: a.company.id, status: "PENDENTE" } });
    const dispensed = await api().patch(`/api/document-requests/items/${pendingItem.id}`).set(ownerA).send({ status: "DISPENSADO" });
    expect(dispensed.status).toBe(200);

    const res = await api().get("/api/document-requests?reference=2026-11").set(ownerA);
    expect(res.body.requests[0]).toMatchObject({ state: "completo", progress: { total: 1, received: 1, pending: 0 } });
    expect((await api().get("/api/portal/pending").set(asPortalA)).body.documentRequests).toEqual([]);
  });

  it("reabrir um item recebido tira o documento ligado; marcar recebido sem arquivo também vale", async () => {
    const received = await prisma.documentRequestItem.findFirst({ where: { companyId: a.company.id, status: "RECEBIDO" } });
    const reopened = await api().patch(`/api/document-requests/items/${received.id}`).set(ownerA).send({ status: "PENDENTE" });
    expect(reopened.body).toMatchObject({ status: "PENDENTE", documentId: null, receivedAt: null });

    const manual = await api().patch(`/api/document-requests/items/${received.id}`).set(ownerA).send({ status: "RECEBIDO" });
    expect(manual.body).toMatchObject({ status: "RECEBIDO", documentId: null });
    expect((await api().patch(`/api/document-requests/items/${received.id}`).set(ownerA).send({ status: "TALVEZ" })).status).toBe(400);
  });

  it("acrescenta itens ao pedido e respeita o limite de 20", async () => {
    const request = await prisma.documentRequest.findFirst({ where: { companyId: a.company.id } });
    const ok = await api().post(`/api/document-requests/${request.id}/items`).set(ownerA).send({ items: ["Comprovante de pró-labore"] });
    const tooMany = await api().post(`/api/document-requests/${request.id}/items`).set(ownerA).send({ items: Array.from({ length: 20 }, (_, i) => `Item ${i}`) });

    expect(ok.status).toBe(201);
    expect(tooMany.status).toBe(400);
  });

  it("o mapa da competência mostra quantos itens foram pedidos e recebidos", async () => {
    const map = await competence(a.company.id, 11, 2026, new Date(Date.UTC(2026, 11, 10)));
    const cell = map.rows.find((r) => r.client.id === a.client.id).cells.documentos;
    expect(cell).toMatchObject({ requested: 2, received: 1 }) // o dispensado não conta;
  });
});

describe("isolamento e perfis", () => {
  it("outra empresa não vê, não altera e não apaga o pedido", async () => {
    const request = await prisma.documentRequest.findFirst({ where: { companyId: a.company.id }, include: { items: true } });

    const list = await api().get("/api/document-requests?reference=2026-11").set(ownerB);
    const patch = await api().patch(`/api/document-requests/items/${request.items[0].id}`).set(ownerB).send({ status: "DISPENSADO" });
    const add = await api().post(`/api/document-requests/${request.id}/items`).set(ownerB).send({ items: ["Intruso"] });
    const del = await api().delete(`/api/document-requests/${request.id}`).set(ownerB);

    expect(list.body.requests).toEqual([]);
    expect([patch.status, add.status, del.status]).toEqual([404, 404, 404]);
    expect(await prisma.documentRequest.count({ where: { id: request.id } })).toBe(1);
  });

  it("o cabeçalho de outra empresa é recusado", async () => {
    const res = await api().get("/api/document-requests").set(authHeaders(b.admin, a.company.id));
    expect(res.status).toBe(403);
  });

  it("cliente do portal e anônimo não usam as rotas do escritório", async () => {
    const asClient = await api().get("/api/document-requests").set(asPortalA);
    const anonymous = await api().get("/api/document-requests");
    expect([asClient.status, anonymous.status]).toEqual([403, 401]);
  });

  it("analista cria pedidos, mas só sócio apaga", async () => {
    const analyst = await api().post("/api/team").set(ownerA).send({ name: "Bruno Analista", email: "bruno-docs@teste.local", password: "senha-forte-1", role: "ANALISTA" });
    expect(analyst.status).toBe(201);
    const login = await api().post("/api/auth/login").send({ email: "bruno-docs@teste.local", password: "senha-forte-1" });
    const asAnalyst = { Authorization: `Bearer ${login.body.token}`, "x-company-id": a.company.id };
    const request = await prisma.documentRequest.findFirst({ where: { companyId: a.company.id } });

    expect((await api().get("/api/document-requests?reference=2026-11").set(asAnalyst)).status).toBe(200);
    expect((await api().delete(`/api/document-requests/${request.id}`).set(asAnalyst)).status).toBe(403);
    expect((await api().delete(`/api/document-requests/${request.id}`).set(ownerA)).status).toBe(204);
    expect(await prisma.documentRequestItem.count({ where: { requestId: request.id } })).toBe(0);
  });

  it("as ações ficam na auditoria", async () => {
    const logs = await prisma.auditLog.findMany({ where: { companyId: a.company.id, module: "DOCUMENTOS" } });
    expect(logs.some((l) => /Pediu 2 documento/.test(l.details))).toBe(true);
  });
});

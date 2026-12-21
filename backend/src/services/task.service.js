import { addMonths } from "date-fns";
import prisma from "../config/prisma.js";

const DEFAULT_TAKE = 50;
const MAX_TAKE = 5000;

// Cria a tarefa e, quando recorrente, uma por mês. Só a primeira recebe o status escolhido.
export async function createSeries(companyId, { title, description, status, priority, dueDate, clientId, installments }) {
  const total = Number(installments) || 1;
  const tasks = Array.from({ length: total }, (_, i) => ({
    title: total > 1 ? `${title} (Mês ${i + 1}/${total})` : title,
    description,
    status: i === 0 ? status || "A_FAZER" : "A_FAZER",
    priority,
    dueDate: addMonths(new Date(dueDate), i),
    clientId: clientId || null,
    companyId,
  }));
  const [first, ...rest] = tasks;
  const created = await prisma.task.create({ data: first });
  if (rest.length) await prisma.task.createMany({ data: rest });
  return created;
}

// Sem "limit" devolve todas (até o teto): o quadro Kanban precisa de todas as tarefas.
export async function list(where, page, limit) {
  const take = limit ? Math.min(Math.max(parseInt(limit) || DEFAULT_TAKE, 1), MAX_TAKE) : MAX_TAKE;
  const skip = (Math.max(parseInt(page) || 1, 1) - 1) * take;
  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, include: { client: { select: { fullName: true } } }, orderBy: { dueDate: "asc" }, skip, take }),
    prisma.task.count({ where }),
  ]);
  return { tasks, total, take };
}

// Abre uma tarefa para cada certificado digital que vence nos próximos 30 dias.
export async function scanCertificates(companyId) {
  const limitDate = new Date(Date.now() + 30 * 86400000);
  const clients = await prisma.client.findMany({ where: { companyId, certificateExpiry: { not: null, lte: limitDate } } });
  let created = 0;
  for (const client of clients) {
    const title = `⚠️ Renovar e-CNPJ: ${client.fullName}`;
    const exists = await prisma.task.findFirst({ where: { companyId, clientId: client.id, title, status: { not: "CONCLUIDO" } } });
    if (exists) continue;
    await prisma.task.create({
      data: {
        title,
        description: `Vence no dia ${client.certificateExpiry.toLocaleDateString("pt-BR")}.`,
        status: "A_FAZER",
        priority: "URGENTE",
        dueDate: client.certificateExpiry,
        clientId: client.id,
        companyId,
      },
    });
    created++;
  }
  return created;
}

// Entradas inválidas são recusadas antes de chegar ao banco.
import { describe, it, expect, beforeAll } from "vitest";
import { api, prisma, resetDatabase, createOffice, authHeaders } from "./helpers.js";

let office, headers, ticket;

beforeAll(async () => {
  await resetDatabase();
  office = await createOffice("V");
  headers = authHeaders(office.admin, office.company.id);
  ticket = await prisma.ticket.create({
    data: { subject: "s", department: "Fiscal", description: "d", clientId: office.client.id, companyId: office.company.id },
  });
});

const post = (url, body) => api().post(url).set(headers).send(body);

describe("validação", () => {
  it("chat: recusa mensagem vazia ou gigante e status inventado", async () => {
    expect((await post(`/api/tickets/${ticket.id}/messages`, { message: "   " })).status).toBe(400);
    expect((await post(`/api/tickets/${ticket.id}/messages`, { message: "x".repeat(5001) })).status).toBe(400);
    expect((await api().put(`/api/tickets/${ticket.id}/status`).set(headers).send({ status: "QUALQUER" })).status).toBe(400);
    expect(await prisma.ticketMessage.count({ where: { ticketId: ticket.id } })).toBe(0);
  });

  it("recusa parcelas sem teto em tarefas e lançamentos", async () => {
    const task = { title: "t", dueDate: "2026-12-01", installments: 100000 };
    const fee = { title: "t", amount: 1, type: "entrada", category: "c", date: "2026-12-01", installments: "100000" };
    expect((await post("/api/tasks", task)).status).toBe(400);
    expect((await post("/api/transactions", fee)).status).toBe(400);
  });

  it("cria a série de tarefas e de parcelas", async () => {
    expect((await post("/api/tasks", { title: "Folha", dueDate: "2026-01-10", installments: 3 })).status).toBe(201);
    expect((await post("/api/transactions", { title: "Contrato", amount: 5, type: "entrada", category: "c", date: "2026-01-10", status: "PAGO", installments: "3" })).status).toBe(201);

    const fees = await prisma.transaction.findMany({ where: { companyId: office.company.id }, orderBy: { date: "asc" } });
    expect(fees.map((f) => f.status)).toEqual(["PAGO", "PENDENTE", "PENDENTE"]);
    expect(await prisma.task.count({ where: { companyId: office.company.id } })).toBe(3);
  });
});

describe("teto de parcelas", () => {
  it('não deixa "1000000e-4" passar como 100 e virar um milhão de linhas', async () => {
    const res = await post("/api/transactions", { title: "Truque", amount: 1, type: "entrada", category: "c", date: "2026-03-01", installments: "1000000e-4" });
    expect(res.status).toBe(201);
    expect(await prisma.transaction.count({ where: { title: { startsWith: "Truque" } } })).toBe(100);
  });
});

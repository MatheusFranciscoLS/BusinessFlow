import { describe, it, expect, beforeAll } from "vitest";
import { api, prisma, resetDatabase, createOffice, createPortalUser, createTransaction, authHeaders } from "./helpers.js";

let a, b, portalA, portalB, ownerA, asPortalA, asPortalB, feeA, paidA, feeB;

const pix = (headers, id) => api().get(`/api/transactions/${id}/pix`).set(headers);

beforeAll(async () => {
  await resetDatabase();
  a = await createOffice("PIXA");
  b = await createOffice("PIXB");
  portalA = await createPortalUser(a.company, a.client);
  portalB = await createPortalUser(b.company, b.client);
  ownerA = authHeaders(a.admin, a.company.id);
  asPortalA = authHeaders(portalA);
  asPortalB = authHeaders(portalB);
  feeA = await createTransaction(a.company.id, { amount: 350.5, status: "PENDENTE", clientId: a.client.id });
  paidA = await createTransaction(a.company.id, { status: "PAGO", clientId: a.client.id });
  feeB = await createTransaction(b.company.id, { amount: 99, status: "PENDENTE", clientId: b.client.id });
});

describe("chave Pix da empresa", () => {
  it("o dono cadastra, a chave é normalizada, e apagar deixa sem chave", async () => {
    const save = (pixKey) => api().put(`/api/companies/${a.company.id}`).set(ownerA).send({ name: a.company.name, pixKey });

    expect((await save("  Pix@Escritorio.com.br ")).body.pixKey).toBe("pix@escritorio.com.br");
    const bad = await save("isso não é chave");
    expect(bad.status).toBe(400);
    expect(bad.body.error).toMatch(/Chave Pix inválida/);
    expect((await prisma.company.findUnique({ where: { id: a.company.id } })).pixKey).toBe("pix@escritorio.com.br");

    expect((await save("")).body.pixKey).toBeNull();
    await save("pix@escritorio.com.br");
  });

  it("outra empresa não altera a chave", async () => {
    const res = await api().put(`/api/companies/${a.company.id}`).set(authHeaders(b.admin, b.company.id)).send({ name: "X", pixKey: "ladrao@x.com" });
    expect(res.status).toBe(400);
    expect((await prisma.company.findUnique({ where: { id: a.company.id } })).pixKey).toBe("pix@escritorio.com.br");
  });
});

describe("Pix de uma cobrança", () => {
  it("o cliente recebe o código com o valor e a chave da empresa", async () => {
    const res = await pix(asPortalA, feeA.id);
    expect(res.status).toBe(200);
    expect(res.body.amount).toBe(350.5);
    expect(res.body.receiver).toBe("Empresa PIXA");
    expect(res.body.payload).toContain("br.gov.bcb.pix0121pix@escritorio.com.br");
    expect(res.body.payload).toContain("5406350.50");
    expect(res.body.payload).toMatch(/6304[0-9A-F]{4}$/);
  });

  it("o gestor também gera o código", async () => {
    expect((await pix(ownerA, feeA.id)).status).toBe(200);
  });

  it("cobrança já paga não tem Pix", async () => {
    const res = await pix(asPortalA, paidA.id);
    expect(res.status).toBe(409);
  });

  it("empresa sem chave cadastrada avisa em vez de gerar código", async () => {
    const res = await pix(asPortalB, feeB.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/chave Pix/);
  });

  it("isolamento: cliente e gestor de outra empresa não veem a cobrança", async () => {
    expect((await pix(asPortalB, feeA.id)).status).toBe(404);
    expect((await pix(authHeaders(b.admin, b.company.id), feeA.id)).status).toBe(404);
  });

  it("isolamento: cliente não pega a cobrança de outro cliente da mesma empresa", async () => {
    const other = await prisma.client.create({ data: { fullName: "Outro", email: "outro@x.com", companyId: a.company.id } });
    const theirs = await createTransaction(a.company.id, { status: "PENDENTE", clientId: other.id });
    expect((await pix(asPortalA, theirs.id)).status).toBe(404);
  });
});

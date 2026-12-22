import { beforeEach, describe, expect, it } from "vitest";
import { api, authHeaders, createOffice, createPortalUser, createTransaction, prisma, resetDatabase } from "./helpers.js";

beforeEach(resetDatabase);

describe("conta e portal", () => {
  it("o cliente não vê o ranking de faturamento dos outros clientes", async () => {
    const { admin, company, client } = await createOffice("R");
    const portal = await createPortalUser(company, client);

    const res = await api().get("/api/dashboard/top-clients").set(authHeaders(portal, company.id));
    expect(res.status).toBe(403);

    const gestor = await api().get("/api/dashboard/top-clients").set(authHeaders(admin, company.id));
    expect(gestor.status).toBe(200);
  });

  it("a foto recusa arquivo que não é imagem ou é grande demais", async () => {
    const { admin } = await createOffice("F");
    const send = (buffer, filename, contentType) =>
      api().put("/api/profile").set(authHeaders(admin)).attach("avatar", buffer, { filename, contentType });

    expect((await send(Buffer.from("<script>"), "x.html", "text/html")).status).toBe(400);
    expect((await send(Buffer.alloc(5 * 1024 * 1024 + 1), "x.png", "image/png")).status).toBe(400);

    // Mesmo com nome .html, a extensão salva vem do tipo.
    const ok = await send(Buffer.from("png"), "x.html", "image/png");
    expect(ok.status).toBe(200);
    expect(ok.body.avatarUrl).toMatch(/^\/uploads\/avatars\/[0-9a-f]+\.png$/);
  });

  it("trocar a senha encerra as sessões abertas", async () => {
    const { admin } = await createOffice("S");
    await prisma.refreshToken.create({
      data: { token: "sessao-antiga", userId: admin.id, expiresAt: new Date(Date.now() + 60_000) },
    });

    await api().put("/api/profile").set(authHeaders(admin)).send({ name: "Novo" });
    expect(await prisma.refreshToken.count()).toBe(1);

    const res = await api()
      .put("/api/profile")
      .set(authHeaders(admin))
      .send({ oldPassword: "senha123", newPassword: "outra-senha-456" });
    expect(res.status).toBe(200);
    expect(await prisma.refreshToken.count()).toBe(0);
  });
});

describe("limite de tentativas", () => {
  it("esgotar o limite de um e-mail não bloqueia o outro", async () => {
    const before = process.env.NODE_ENV;
    process.env.NODE_ENV = "production"; // os limites são desligados em teste
    try {
      const ask = (email) => api().post("/api/auth/forgot-password").send({ email });
      for (let i = 0; i < 10; i++) await ask("um@teste.local");
      expect((await ask("um@teste.local")).status).toBe(429);
      expect((await ask("outro@teste.local")).status).not.toBe(429);
    } finally {
      process.env.NODE_ENV = before;
    }
  });
});

describe("dar baixa", () => {
  it("mandar só a situação não apaga o cliente do lançamento; vazio desvincula", async () => {
    const { admin, company, client } = await createOffice("B");
    const tx = await createTransaction(company.id, { clientId: client.id, status: "PENDENTE" });
    const put = (body) => api().put(`/api/transactions/${tx.id}`).set(authHeaders(admin, company.id)).send(body);
    const stored = () => prisma.transaction.findUnique({ where: { id: tx.id } });

    expect((await put({ status: "PAGO" })).status).toBe(200);
    expect((await stored()).clientId).toBe(client.id);

    expect((await put({ clientId: "" })).status).toBe(200);
    expect((await stored()).clientId).toBeNull();
  });
});

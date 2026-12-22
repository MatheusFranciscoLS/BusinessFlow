import { beforeEach, describe, expect, it } from "vitest";
import { api, authHeaders, createOffice, createPortalUser, prisma, resetDatabase } from "./helpers.js";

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

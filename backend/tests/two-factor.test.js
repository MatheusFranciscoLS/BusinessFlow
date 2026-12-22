import { describe, it, expect, beforeAll, vi } from "vitest";
import { api, prisma, resetDatabase, createUser, authHeaders, sessionCookie } from "./helpers.js";

vi.mock("../src/services/email.service.js", () => ({ sendLoginCode: vi.fn(async () => {}) }));
import { sendLoginCode } from "../src/services/email.service.js";

const lastCode = () => sendLoginCode.mock.calls.at(-1)[1];
const wrongCode = () => (lastCode() === "000000" ? "111111" : "000000");
const login = (user) => api().post("/api/auth/login").send({ email: user.email, password: "senha123" });
const send = (challenge, code) => api().post("/api/auth/login-code").send({ challenge, code });
const enable = async () => {
  const user = await createUser();
  await prisma.user.update({ where: { id: user.id }, data: { twoFactor: true } });
  return user;
};

beforeAll(resetDatabase);

describe("verificação em duas etapas", () => {
  it("senha certa não abre sessão sem o código, e o código vale uma vez", async () => {
    const user = await enable();
    const first = await login(user);
    expect(first.body).toEqual({ twoFactor: true, challenge: expect.any(String) });
    expect(first.headers["set-cookie"]).toBeUndefined();

    const ok = await send(first.body.challenge, lastCode());
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(sessionCookie(ok)).toBeTruthy();
    expect((await send(first.body.challenge, lastCode())).status).toBe(401);
  });

  it("o desafio não serve como token de acesso", async () => {
    const { body } = await login(await enable());
    const res = await api().get("/api/profile").set("Authorization", `Bearer ${body.challenge}`);
    expect(res.status).toBe(401);
  });

  it("dez erros travam, e nem um código novo depois do vencimento dá outras chances", async () => {
    const user = await enable();
    const { body } = await login(user);
    for (let i = 0; i < 10; i++) expect((await send(body.challenge, wrongCode())).status).toBe(401);
    const sent = sendLoginCode.mock.calls.length;
    const again = await login(user);
    expect(sendLoginCode.mock.calls.length).toBe(sent);
    expect(again.status).toBe(429);
    await prisma.user.update({ where: { id: user.id }, data: { loginCodeExpiresAt: new Date(Date.now() - 1000) } });
    expect((await login(user)).status).toBe(429);
  });

  it("ligar pede a senha e um código recebido; desligar pede a senha", async () => {
    const user = await createUser();
    const set = (body) => api().post("/api/auth/two-factor").set(authHeaders(user)).send(body);
    expect((await set({ enabled: true, password: "errada" })).status).toBe(400);
    expect((await set({ enabled: true, password: "senha123" })).body).toEqual({ codeSent: true });
    expect((await set({ enabled: true, password: "senha123", code: wrongCode() })).status).toBe(400);
    expect((await set({ enabled: true, password: "senha123", code: lastCode() })).body).toEqual({ twoFactor: true });
    expect((await set({ enabled: false, password: "errada" })).status).toBe(400);
    expect((await set({ enabled: false, password: "senha123" })).body).toEqual({ twoFactor: false });
  });

  it("ligar derruba as outras sessões e mantém a atual", async () => {
    const user = await createUser();
    const current = sessionCookie(await login(user));
    await login(user);
    const set = (body) => api().post("/api/auth/two-factor").set(authHeaders(user)).set("Cookie", current).send(body);
    await set({ enabled: true, password: "senha123" });
    await set({ enabled: true, password: "senha123", code: lastCode() });
    expect(await prisma.refreshToken.count({ where: { userId: user.id } })).toBe(1);
    expect((await api().post("/api/auth/refresh-token").set("Cookie", current)).status).toBe(200);
  });

  it("o perfil não troca o e-mail que recebe os códigos", async () => {
    const user = await createUser();
    await api().put("/api/profile").set(authHeaders(user)).field("email", "outro@teste.com");
    expect((await prisma.user.findUnique({ where: { id: user.id } })).email).toBe(user.email);
  });
});

import { describe, it, expect } from "vitest";
import { rateKey, rateLimitFor, IP_LIMIT, USER_LIMIT } from "../src/middlewares/rateLimit.js";
import jwt from "jsonwebtoken";
import { tokenFor } from "./helpers.js";

const req = (token) => ({ ip: "10.0.0.1", headers: token ? { authorization: `Bearer ${token}` } : {} });

describe("limite geral da API", () => {
  it("quem está logado conta por usuário e tem teto maior que o do IP", () => {
    const token = tokenFor({ id: "u1", email: "a@b.c", role: "ADMIN" });
    expect(rateKey(req(token))).toBe("u:u1");
    expect(rateLimitFor(req(token))).toBe(USER_LIMIT);
    expect(USER_LIMIT).toBeGreaterThan(IP_LIMIT);
  });

  it("duas pessoas na mesma rede não dividem o limite", () => {
    const a = rateKey(req(tokenFor({ id: "u1", role: "ADMIN" })));
    const b = rateKey(req(tokenFor({ id: "u2", role: "ADMIN" })));
    expect(a).not.toBe(b);
  });

  it("token falso ou ausente cai no limite por IP", () => {
    for (const r of [req(), req("lixo"), req(tokenFor({ id: "u1" }).slice(0, -3) + "abc")]) {
      expect(rateKey(r)).toBe("10.0.0.1");
      expect(rateLimitFor(r)).toBe(IP_LIMIT);
    }
  });

  it("na demo (conta única) o IP entra na chave: um visitante não esgota o limite do outro", () => {
    const token = jwt.sign({ id: "demo1", demo: true }, process.env.JWT_SECRET);
    const from = (ip) => ({ ip, headers: { authorization: `Bearer ${token}` } });
    expect(rateKey(from("10.0.0.1"))).not.toBe(rateKey(from("10.0.0.2")));
  });
});

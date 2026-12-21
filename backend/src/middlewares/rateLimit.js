import jwt from "jsonwebtoken";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

// Limite geral da API. Quem está logado conta por usuário (token conferido), não por rede:
// um escritório inteiro atrás do mesmo IP não divide um limite só. Sem login, conta por IP.
export const WINDOW_MS = 15 * 60 * 1000;
export const IP_LIMIT = 300;
export const USER_LIMIT = 1500;

// Só vale o id de um token com assinatura boa: o id vindo de um token falso não abre uma conta de limite nova.
export function verifiedUserId(req) {
  const [scheme, token] = String(req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET).id ?? null;
  } catch {
    return null;
  }
}

export const rateKey = (req) => {
  const userId = verifiedUserId(req);
  return userId ? `u:${userId}` : ipKeyGenerator(req.ip);
};
export const rateLimitFor = (req) => (verifiedUserId(req) ? USER_LIMIT : IP_LIMIT);

export const apiLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: rateLimitFor,
  keyGenerator: rateKey,
  message: { error: "Muitas requisições. Tente novamente em alguns minutos." },
  standardHeaders: true,
  legacyHeaders: false,
});

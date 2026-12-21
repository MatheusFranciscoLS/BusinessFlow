import jwt from "jsonwebtoken";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

// Limite geral da API. Quem está logado conta por usuário (token conferido), não por rede:
// um escritório inteiro atrás do mesmo IP não divide um limite só. Sem login, conta por IP.
export const WINDOW_MS = 15 * 60 * 1000;
export const IP_LIMIT = 300;
export const USER_LIMIT = 1500;

// Só vale o id de um token com assinatura boa: o id vindo de um token falso não abre uma conta de limite nova.
function verifiedToken(req) {
  const [scheme, token] = String(req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export const verifiedUserId = (req) => verifiedToken(req)?.id ?? null;

// A sessão da demo é a mesma conta para todo visitante: ali o IP entra na chave, senão um visitante esgota o limite dos outros.
export const rateKey = (req) => {
  const decoded = verifiedToken(req);
  if (!decoded?.id) return ipKeyGenerator(req.ip);
  return decoded.demo ? `u:${decoded.id}:${ipKeyGenerator(req.ip)}` : `u:${decoded.id}`;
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

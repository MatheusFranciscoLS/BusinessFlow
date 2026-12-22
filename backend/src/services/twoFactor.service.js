import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { sendLoginCode } from "./email.service.js";

// Verificação em duas etapas: código de 6 dígitos por e-mail, opcional por usuário.
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const LOCK_MS = 24 * 60 * 60 * 1000;

// Chave própria: o desafio não pode valer como token de acesso.
const challengeKey = () => `${process.env.JWT_SECRET}:2fa`;
const hashCode = (code) => crypto.createHmac("sha256", challengeKey()).update(String(code)).digest("hex");
const fail = (message, status) => Object.assign(new Error(message), { status });

// As tentativas erradas se acumulam entre um código e outro: só zeram quando um código
// é aceito ou depois de 24 horas. Quem tem a senha não ganha chances novas.
async function issueCode(user) {
  const recent = Boolean(user.loginCodeExpiresAt) && Date.now() - user.loginCodeExpiresAt < LOCK_MS;
  if (recent && user.loginCodeAttempts >= MAX_ATTEMPTS) {
    throw fail("Muitos códigos errados. Tente de novo amanhã.", 429);
  }
  if (user.loginCodeHash && user.loginCodeExpiresAt > new Date()) return;
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  await prisma.user.update({
    where: { id: user.id },
    data: { loginCodeHash: hashCode(code), loginCodeExpiresAt: new Date(Date.now() + CODE_TTL_MS), loginCodeAttempts: recent ? user.loginCodeAttempts : 0 },
  });
  try {
    await sendLoginCode(user, code);
  } catch (err) {
    console.error("Erro ao enviar o código de acesso:", err.message);
    await prisma.user.update({ where: { id: user.id }, data: { loginCodeHash: null } });
    throw fail("Não foi possível enviar o código por e-mail. Tente de novo.", 503);
  }
}

// Confere e gasta o código. A tentativa é contada antes, para valer também em pedidos simultâneos.
async function useCode(userId, code) {
  const counted = await prisma.user.updateMany({
    where: { id: userId, loginCodeHash: { not: null }, loginCodeExpiresAt: { gt: new Date() }, loginCodeAttempts: { lt: MAX_ATTEMPTS } },
    data: { loginCodeAttempts: { increment: 1 } },
  });
  if (!counted.count) throw fail("Código vencido ou com tentativas demais. Entre de novo.", 401);
  const used = await prisma.user.updateMany({
    where: { id: userId, loginCodeHash: hashCode(String(code ?? "").trim()) },
    data: { loginCodeHash: null, loginCodeExpiresAt: null, loginCodeAttempts: 0 },
  });
  if (!used.count) throw fail("Código incorreto.", 401);
}

export async function startChallenge(user) {
  await issueCode(user);
  return { twoFactor: true, challenge: jwt.sign({ sub: user.id }, challengeKey(), { expiresIn: "10m" }) };
}

export async function solveChallenge(challenge, code) {
  let userId;
  try {
    userId = jwt.verify(String(challenge), challengeKey()).sub;
  } catch {
    throw fail("O pedido de acesso venceu. Entre de novo.", 401);
  }
  await useCode(userId, code);
  return prisma.user.findUnique({ where: { id: userId } });
}

// Ligar ou desligar pede a senha. Para ligar, é preciso digitar um código que chegou:
// assim ninguém fica trancado fora por causa de um e-mail que não existe.
export async function setTwoFactor(userId, { enabled, password, code }, keepTokenHash) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(String(password ?? ""), user.password))) {
    throw fail("Senha atual incorreta.", 400);
  }
  if (enabled === true && !code) {
    await issueCode(user);
    return { codeSent: true };
  }
  if (enabled === true) {
    // Aqui o erro não pode ser 401, senão a tela entende que a sessão expirou.
    await useCode(userId, code).catch((err) => { throw fail(err.message, 400); });
  }
  // Mudou a proteção da conta: as outras sessões abertas caem.
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { twoFactor: enabled === true } }),
    prisma.refreshToken.deleteMany({ where: { userId, NOT: { token: keepTokenHash } } }),
  ]);
  return { twoFactor: enabled === true };
}

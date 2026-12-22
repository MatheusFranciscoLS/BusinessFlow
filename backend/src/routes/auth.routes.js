import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { z } from "zod";
import bcrypt from "bcryptjs";
import * as authController from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { requireManager } from "../middlewares/roles.js";
import { verifiedUserId } from "../middlewares/rateLimit.js";
import prisma from "../config/prisma.js";

const router = Router();

// Login: só as tentativas erradas contam. Por e-mail (segura a força bruta numa conta, venha de onde vier)
// e por IP. shortcut: o login chega pelo proxy da Vercel, então o IP é o dela e é compartilhado.
const loginLimiter = (limit, keyGenerator) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { error: "Muitas tentativas. Tente novamente em 15 minutos." },
  });
const byIp = (req) => ipKeyGenerator(req.ip);
const byEmail = (req) => String(req.body?.email || "").trim().toLowerCase() || byIp(req);
// Mesmo motivo do login: o IP pode ser o do proxy, então o limite apertado é por conta, não por rede.
const byAccount = (req) => verifiedUserId(req) || byEmail(req);

const sensitive = (limit, keyGenerator) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { error: "Muitas tentativas. Tente novamente em 15 minutos." },
  });
// Um contador por rota: esgotar "esqueci a senha" não trava o cadastro nem a troca de senha.
const perAccount = () => [sensitive(100, byIp), sensitive(10, byAccount)];

router.get("/config", authController.publicConfig);
router.post("/login", loginLimiter(100, byIp), loginLimiter(10, byEmail), authController.login);
router.post("/login-code", loginLimiter(100, byIp), authController.loginCode);
router.post("/two-factor", ...perAccount(), authMiddleware, authController.twoFactor);
// Limite maior: uma apresentação para uma turma sai quase toda do mesmo IP.
const demoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { error: "Muitas entradas na demonstração. Tente novamente em 15 minutos." },
});
router.post("/demo-login", demoLimiter, authController.demoLogin);
router.post("/register", ...perAccount(), authController.register);
router.post("/forgot-password", ...perAccount(), authController.forgotPassword);
router.post("/reset-password", sensitive(100, byIp), authController.resetPassword);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logout);

// =========================================================
// GESTÃO DE ACESSOS DO PORTAL DO CLIENTE
// Só o gestor dono da empresa mexe nos acessos dela.
// =========================================================
const clientAccountSchema = z.object({
  name: z.string().min(3, "Nome deve ter no mínimo 3 caracteres"),
  email: z.string().email("Formato de e-mail inválido"),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
  companyId: z.string().min(1, "Empresa não informada"),
});

const ownsCompany = (userId, companyId) =>
  prisma.company.count({ where: { id: companyId, userId } });

router.use("/client-account", authMiddleware, requireManager);

router.post("/client-account", async (req, res) => {
  try {
    const parsed = clientAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }
    const { name, email, password, companyId } = parsed.data;

    if (!(await ownsCompany(req.user.id, companyId))) {
      return res.status(403).json({ error: "Acesso negado a esta empresa." });
    }

    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists)
      return res.status(400).json({ error: "E-mail já tem acesso." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const clientUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "CLIENT",
        companyAccessId: companyId,
      },
      select: { id: true, name: true, email: true, role: true },
    });
    return res.status(201).json(clientUser);
  } catch (error) {
    return res.status(500).json({ error: "Erro ao criar acesso." });
  }
});

router.get("/client-account/:companyId", async (req, res) => {
  try {
    const { companyId } = req.params;
    if (!(await ownsCompany(req.user.id, companyId))) {
      return res.status(403).json({ error: "Acesso negado a esta empresa." });
    }

    const clients = await prisma.user.findMany({
      where: { companyAccessId: companyId, role: "CLIENT" },
      select: { id: true, name: true, email: true },
    });
    return res.json(clients);
  } catch (error) {
    return res.status(500).json({ error: "Erro ao buscar acessos." });
  }
});

router.delete("/client-account/:userId", async (req, res) => {
  try {
    const access = await prisma.user.findFirst({
      where: {
        id: req.params.userId,
        role: "CLIENT",
        companyAccessId: { not: null },
      },
      select: { id: true, companyAccessId: true },
    });

    if (
      !access ||
      !(await ownsCompany(req.user.id, access.companyAccessId))
    ) {
      return res.status(404).json({ error: "Acesso não encontrado." });
    }

    await prisma.user.delete({ where: { id: access.id } });
    return res.json({ message: "Acesso revogado." });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao revogar acesso." });
  }
});

export default router;

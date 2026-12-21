import { Router } from "express";
import * as ticketController from "../controllers/ticket.controller.js";
import { authMiddleware } from "../middlewares/auth.js";
import { companyMiddleware } from "../middlewares/company.js";
import { portalScope } from "../middlewares/portal.js";
import { requireManager } from "../middlewares/roles.js";
import prisma from "../config/prisma.js";

import { validate, ticketCreate, ticketMessage, ticketStatus } from "../validation/schemas.js";

const router = Router();

router.use(authMiddleware);
router.use(companyMiddleware);
router.use(portalScope);

// 🔥 INTERCEPTOR ZERO TRUST
router.use(async (req, res, next) => {
  try {
    const userId = req.user?.id || req.userId;
    const loggedUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!loggedUser)
      return res.status(401).json({ error: "Utilizador não encontrado." });

    // Sobrescreve a URL com a verdade
    req.query.role = loggedUser.role;
    req.query.userEmail = loggedUser.email;
    next();
  } catch (error) {
    return res.status(500).json({ error: "Falha na segurança da rota." });
  }
});

router.get("/unread-count", ticketController.getUnreadCount);
router.post("/", validate(ticketCreate), ticketController.create);
router.get("/", ticketController.getAll);
router.post("/:id/messages", validate(ticketMessage), ticketController.addMessage);
router.put("/:id/read", ticketController.markAsRead);
router.put("/:id/status", requireManager, validate(ticketStatus), ticketController.updateStatus);

export default router;

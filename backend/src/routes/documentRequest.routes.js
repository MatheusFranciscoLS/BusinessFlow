import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.js";
import { requireManager, requireSocio } from "../middlewares/roles.js";
import { companyMiddleware } from "../middlewares/company.js";
import { registerLog } from "../services/audit.service.js";
import * as requests from "../services/documentRequest.service.js";

const router = Router();

// Pedidos de documentos são do escritório; o cliente só os vê e atende pelo portal.
router.use(authMiddleware, requireManager, companyMiddleware);

const handle = (action) => async (req, res) => {
  try {
    return await action(req, res);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.status ? err.message : "Erro ao processar o pedido de documentos." });
  }
};

const currentReference = () => {
  const now = new Date();
  const previous = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, "0")}`;
};

// Sem competência na URL: a anterior, que é a que o escritório fecha neste mês.
router.get("/", handle(async (req, res) => res.json(await requests.list(req.companyId, req.query.reference ?? currentReference()))));

router.post("/", handle(async (req, res) => {
  const { request, client } = await requests.create(req.companyId, req.body);
  await registerLog(req.companyId, req.actor, "CREATE", "DOCUMENTOS", `Pediu ${request.items.length} documento(s) de ${request.reference} a ${client.fullName}`);
  return res.status(201).json(request);
}));

router.post("/:id/items", handle(async (req, res) => {
  const request = await requests.addItems(req.companyId, req.params.id, req.body?.items);
  await registerLog(req.companyId, req.actor, "UPDATE", "DOCUMENTOS", `Acrescentou itens ao pedido de documentos de ${request.reference}`);
  return res.status(201).json({ ok: true });
}));

router.patch("/items/:itemId", handle(async (req, res) => {
  const item = await requests.setItemStatus(req.companyId, req.params.itemId, req.body?.status);
  await registerLog(req.companyId, req.actor, "UPDATE", "DOCUMENTOS", `Marcou "${item.label}" (${item.request.client.fullName}, ${item.request.reference}) como ${item.status}`);
  return res.json(item);
}));

router.delete("/:id", requireSocio, handle(async (req, res) => {
  const request = await requests.remove(req.companyId, req.params.id);
  await registerLog(req.companyId, req.actor, "DELETE", "DOCUMENTOS", `Apagou o pedido de documentos de ${request.reference} de ${request.client.fullName}`);
  return res.status(204).send();
}));

export default router;

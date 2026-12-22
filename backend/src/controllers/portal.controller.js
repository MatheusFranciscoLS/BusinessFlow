import path from "path";
import prisma from "../config/prisma.js";
import { saveUploadedFile, deleteStoredFile } from "../services/file.service.js";
import { isIncome } from "../utils/transactionType.js";
import { sumMoney } from "../utils/money.js";
import { monthRange } from "../services/home.service.js";
import { registerLog } from "../services/audit.service.js";
import { findPendingItemForClient, pendingForClient } from "../services/documentRequest.service.js";

export const CLIENT_UPLOAD_CATEGORY = "Enviado pelo cliente";

// Só tipos de arquivo comuns de contabilidade (nada que rode script, como HTML ou SVG).
const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".xml", ".ofx", ".csv", ".xlsx", ".xls", ".docx", ".doc", ".txt"];

// Comprovante de pagamento é imagem ou PDF.
const RECEIPT_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];
const RECEIVABLE_STATUS = ["PENDENTE", "ATRASADO", "EM ANÁLISE"];

// O cliente avisa que pagou uma cobrança: anexa o comprovante e a cobrança passa para "Em análise",
// até o escritório conferir e dar baixa. O cliente não altera valor, título nem data: só o anexo e o status.
export async function sendReceipt(req, res) {
  try {
    if (!req.portal?.clientId) {
      return res.status(403).json({ error: "Seu acesso não está vinculado a um cadastro de cliente." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Anexe o comprovante (PDF ou imagem)." });
    }
    const extension = path.extname(req.file.originalname || "").toLowerCase();
    if (!RECEIPT_EXTENSIONS.includes(extension)) {
      return res.status(400).json({ error: `Comprovante deve ser ${RECEIPT_EXTENSIONS.join(", ")}.` });
    }

    const transaction = await prisma.transaction.findFirst({
      where: { id: String(req.body.transactionId || ""), companyId: req.companyId, clientId: req.portal.clientId },
    });
    if (!transaction || !isIncome(transaction.type) || !RECEIVABLE_STATUS.includes(transaction.status)) {
      return res.status(404).json({ error: "Cobrança não encontrada ou já paga." });
    }

    const receiptUrl = await saveUploadedFile(req.companyId, req.file);
    const updated = await prisma.transaction.update({
      where: { id: transaction.id },
      data: { receiptUrl, status: "EM ANÁLISE" },
      select: { id: true, status: true },
    });
    await deleteStoredFile(transaction.receiptUrl); // reenvio troca o comprovante anterior

    await registerLog(req.companyId, req.actor, "UPDATE", "FINANCEIRO", `Cliente enviou o comprovante de: ${transaction.title}`);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Erro ao enviar o comprovante." });
  }
}

// O cliente do portal envia um documento para o escritório. O dono do documento
// (cliente) e a categoria são definidos pelo servidor, não pelo que veio na requisição.
export async function uploadDocument(req, res) {
  try {
    if (!req.portal?.clientId) {
      return res.status(403).json({ error: "Seu acesso não está vinculado a um cadastro de cliente." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Ficheiro não recebido pelo servidor." });
    }

    const extension = path.extname(req.file.originalname || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return res.status(400).json({ error: `Tipo de arquivo não aceito. Envie: ${ALLOWED_EXTENSIONS.join(", ")}.` });
    }

    // Envio para atender um item do pedido de documentos: o item precisa ser deste cliente e estar pendente.
    const itemId = String(req.body.requestItemId || "").trim();
    const item = itemId ? await findPendingItemForClient(req.companyId, req.portal.clientId, itemId) : null;
    if (itemId && !item) {
      return res.status(404).json({ error: "Item do pedido não encontrado ou já recebido." });
    }

    const name = String(req.body.name || "").trim() || (item ? `${item.label} (${item.request.reference})` : req.file.originalname);
    const fileUrl = await saveUploadedFile(req.companyId, req.file);

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          name: name.slice(0, 120),
          category: CLIENT_UPLOAD_CATEGORY,
          fileUrl,
          clientId: req.portal.clientId,
          companyId: req.companyId,
        },
      });
      if (item) {
        await tx.documentRequestItem.update({ where: { id: item.id }, data: { status: "RECEBIDO", receivedAt: new Date(), documentId: created.id } });
      }
      return created;
    });

    await registerLog(req.companyId, req.actor, "CREATE", "DOCUMENTOS", `Enviou um documento pelo portal: ${document.name}`);
    return res.status(201).json(document);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

// O que está pendente para o cliente do portal: cobranças, documentos para assinar ou
// ler, chamados com resposta nova e tarefas em aberto. Só dados do próprio cliente.
export async function pending(req, res) {
  try {
    if (!req.portal?.clientId) {
      return res.json({ unpaidTransactions: [], documentsToSign: [], unreadDocuments: 0, ticketsWithReply: 0, openTasks: [], documentRequests: [] });
    }

    const where = { companyId: req.companyId, clientId: req.portal.clientId };
    const now = new Date();
    const thisMonth = monthRange(now.getUTCFullYear(), now.getUTCMonth() + 1);
    const [unpaid, toSign, unreadDocuments, ticketsWithReply, openTasks, documentRequests, paid, documents, tasksDone] = await Promise.all([
      prisma.transaction.findMany({
        where: { ...where, status: { not: "PAGO" }, type: { in: ["entrada", "income"] } },
        select: { id: true, title: true, amount: true, date: true },
        orderBy: { date: "asc" },
      }),
      prisma.document.findMany({
        where: { ...where, isSigned: false, category: { not: CLIENT_UPLOAD_CATEGORY } },
        select: { id: true, name: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.document.count({ where: { ...where, readAt: null, category: { not: CLIENT_UPLOAD_CATEGORY } } }),
      prisma.ticket.count({ where: { ...where, hasUnreadClient: true } }),
      prisma.task.findMany({
        where: { ...where, status: { not: "CONCLUIDO" } },
        select: { id: true, title: true, dueDate: true },
        orderBy: { dueDate: "asc" },
        take: 20,
      }),
      pendingForClient(req.companyId, req.portal.clientId),
      prisma.transaction.findMany({
        where: { ...where, status: "PAGO", type: { in: ["entrada", "income"] }, date: thisMonth },
        select: { amount: true },
      }),
      prisma.document.count({ where: { ...where, createdAt: thisMonth, category: { not: CLIENT_UPLOAD_CATEGORY } } }),
      prisma.task.count({ where: { ...where, status: "CONCLUIDO", updatedAt: thisMonth } }),
    ]);

    return res.json({
      unpaidTransactions: unpaid,
      documentsToSign: toSign,
      unreadDocuments,
      ticketsWithReply,
      openTasks,
      documentRequests,
      month: { paid: sumMoney(paid.map((t) => t.amount)), documents, tasksDone },
    });
  } catch (err) {
    return res.status(500).json({ error: "Erro ao buscar as pendências." });
  }
}

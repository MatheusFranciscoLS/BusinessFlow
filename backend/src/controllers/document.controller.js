import * as documentService from "../services/document.service.js";
import { saveUploadedFile, deleteStoredFile, sendStoredFile } from "../services/file.service.js";
import { sendDocumentNotification } from "../services/email.service.js";
import prisma from "../config/prisma.js";
import { registerLog } from "../services/audit.service.js"; // 🔥 1. Importamos a Caixa Preta


export async function create(req, res) {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ error: "Ficheiro não recebido pelo servidor." });

    // O cliente informado precisa ser desta empresa.
    const owner = await prisma.client.findFirst({
      where: { id: req.body.clientId, companyId: req.companyId },
      select: { id: true },
    });
    if (!owner)
      return res.status(400).json({ error: "Cliente não encontrado nesta empresa." });

    const fileUrl = await saveUploadedFile(req.companyId, req.file);

    // 1. Grava o documento no banco de dados primeiro
    const document = await documentService.createDocument(
      req.companyId,
      req.body,
      fileUrl,
    );

    // 🔥 2. ESPIÃO: Alarme disparado no Upload!
    await registerLog(
      req.companyId,
      req.actor,
      "CREATE",
      "DOCUMENTOS",
      `Fez o upload de um novo documento: ${document.name} (Categoria: ${document.category})`,
    );

    // Gatilho de E-mail em Background
    if (req.body.clientId) {
      Promise.all([
        prisma.client.findUnique({ where: { id: req.body.clientId } }),
        prisma.company.findUnique({ where: { id: req.companyId } }),
      ])
        .then(([client, company]) => {
          if (client && client.email && company) {
            const primeiroNome = client.fullName.split(" ")[0];
            sendDocumentNotification(
              client.email,
              primeiroNome,
              document.name,
              company.name,
            );
          }
        })
        .catch((err) =>
          console.error("Erro ao buscar dados para o e-mail:", err),
        );
    }

    return res.status(201).json(document);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function getAll(req, res) {
  try {
    const { role, userEmail } = req.query;
    const documents = await documentService.getDocuments(
      req.companyId,
      role,
      userEmail,
    );
    return res.status(200).json(documents);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function remove(req, res) {
  try {
    // 🔥 Precisamos descobrir o nome do documento ANTES de o apagar, para podermos dedurar no log!
    const existingDoc = await prisma.document.findFirst({
      where: { id: req.params.id, companyId: req.companyId },
    });

    if (!existingDoc)
      return res.status(404).json({ error: "Documento não encontrado." });

    await documentService.deleteDocument(req.companyId, req.params.id);
    await deleteStoredFile(existingDoc.fileUrl);

    // 🔥 3. ESPIÃO: Alarme disparado na exclusão do ficheiro!
    await registerLog(
      req.companyId,
      req.actor,
      "DELETE",
      "DOCUMENTOS",
      `Apagou permanentemente o documento do cofre: ${existingDoc.name}`,
    );

    return res.status(204).send();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

// Busca o documento respeitando a empresa e, no portal, o cliente dono dele.
async function findVisibleDocument(req) {
  const where = { id: req.params.id, companyId: req.companyId };
  if (req.portal) where.clientId = req.portal.clientId ?? "sem-cadastro";
  return prisma.document.findFirst({ where });
}

export async function markAsRead(req, res) {
  try {
    const existing = await findVisibleDocument(req);
    if (!existing)
      return res.status(404).json({ error: "Documento não encontrado." });

    const doc = await prisma.document.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
    return res.json(doc);
  } catch (error) {
    return res
      .status(500)
      .json({ error: "Erro ao confirmar leitura do documento." });
  }
}

export async function downloadFile(req, res) {
  try {
    const doc = await findVisibleDocument(req);
    if (!doc) return res.status(404).json({ error: "Documento não encontrado." });
    return await sendStoredFile(res, doc.fileUrl, req.companyId);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function sign(req, res) {
  try {
    // Captura o IP real de onde o cliente está a aceder
    // req.ip respeita o "trust proxy" do app: pega o IP que o proxy viu, e não um
    // cabeçalho X-Forwarded-For mandado pelo próprio cliente.
    const ipAddress = req.ip || "IP Desconhecido";

    // Pega o e-mail do cliente injetado pelo nosso middleware de segurança
    const userEmail = req.query.userEmail;

    const signedDoc = await documentService.signDocument(
      req.companyId,
      req.params.id,
      userEmail,
      ipAddress
    );

    // 🕵️ ESPIÃO: Grava na Caixa Preta que o documento tem valor legal agora
    await registerLog(
      req.companyId,
      req.actor,
      "UPDATE",
      "COFRE DIGITAL",
      `Assinou eletronicamente o documento: ${signedDoc.name} (IP: ${ipAddress})`
    );

    return res.status(200).json(signedDoc);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

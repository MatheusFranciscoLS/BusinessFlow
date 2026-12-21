import { z } from "zod";

// Conferência do que chega nas rotas. As listas são as mesmas das restrições do banco.
const PRIORITIES = ["BAIXA", "NORMAL", "MEDIA", "ALTA", "URGENTE"];
const TASK_STATUSES = ["A_FAZER", "EM_ANDAMENTO", "CONCLUIDO"];
const TICKET_STATUSES = ["ABERTO", "EM_ANDAMENTO", "RESOLVIDO", "FECHADO"];

const text = (label, max) =>
  z.string({ message: `Preencha ${label}.` }).trim().min(1, `Preencha ${label}.`).max(max, `Máximo de ${max} caracteres em ${label}.`);
const date = z.string({ message: "Informe a data." }).refine((v) => !Number.isNaN(Date.parse(v)), "Data inválida.");
// Teto de parcelas: cada uma vira uma linha no banco.
const installments = z.coerce.number().int().min(1).max(120, "Máximo de 120 parcelas.").optional().or(z.literal(""));
const priority = z.enum(PRIORITIES, { message: "Prioridade inválida." });

export const transactionCreate = z.object({ title: text("o título", 200), category: text("a categoria", 100), date, installments });
export const transactionUpdate = z.object({ title: text("o título", 200).optional(), date: date.optional().or(z.literal("")) });

export const taskCreate = z.object({
  title: text("o título", 200),
  dueDate: date,
  description: z.string().max(5000).nullish(),
  status: z.enum(TASK_STATUSES, { message: "Status inválido." }).optional(),
  priority: priority.optional(),
  installments,
});
export const taskUpdate = z.object({
  status: z.enum(TASK_STATUSES, { message: "Status inválido." }).optional(),
  priority: priority.optional(),
  dueDate: date.optional(),
  description: z.string().max(5000).nullish(),
});

export const ticketCreate = z.object({
  subject: text("o assunto", 200),
  department: text("o departamento", 100),
  description: text("a descrição", 5000),
  priority: priority.optional(),
});
export const ticketMessage = z.object({ message: text("a mensagem", 5000) });
export const ticketStatus = z.object({
  status: z.enum(TICKET_STATUSES, { message: "Status inválido." }).optional(),
  priority: priority.optional(),
});

// Só barra o que é inválido; o corpo segue como chegou para o controller.
export const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body ?? {});
  if (parsed.success) return next();
  return res.status(400).json({ error: parsed.error.issues[0].message });
};

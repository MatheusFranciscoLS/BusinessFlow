import prisma from "../config/prisma.js";
import { DEMO_DOMAIN, isDemoEmail } from "../utils/demo.js";
import { sendBillingReminder } from "./email.service.js";

const DAY = 86_400_000;

// Janelas em dias até o vencimento. São faixas, não um dia exato, porque o servidor
// gratuito dorme. Cobrança muito antiga fica de fora para ligar o aviso não disparar um lote.
const WINDOWS = [
  { field: "reminderBeforeAt", from: 1, to: 3, late: false },
  { field: "reminderAfterAt", from: -7, to: -3, late: true },
];

// Aviso por e-mail antes e depois do vencimento. Só para escritórios que ligaram, uma vez de cada.
export async function sendBillingReminders(now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let sent = 0;

  for (const { field, from, to, late } of WINDOWS) {
    const due = await prisma.transaction.findMany({
      where: {
        [field]: null,
        type: { in: ["entrada", "income"] },
        status: { not: "PAGO" },
        date: { gte: new Date(today + from * DAY), lt: new Date(today + (to + 1) * DAY) },
        clientId: { not: null },
        company: { billingReminders: true, user: { email: { not: { endsWith: `@${DEMO_DOMAIN}` } } } },
      },
      include: { client: { select: { fullName: true, email: true } }, company: { select: { name: true } } },
    });

    for (const t of due) {
      if (!t.client.email || isDemoEmail(t.client.email)) continue;
      // Marca antes de enviar: duas execuções juntas não mandam duas vezes.
      const claimed = await prisma.transaction.updateMany({ where: { id: t.id, [field]: null }, data: { [field]: now } });
      if (!claimed.count) continue;
      try {
        await sendBillingReminder({
          to: t.client.email,
          clientName: t.client.fullName,
          companyName: t.company.name,
          title: t.title,
          amount: Number(t.amount),
          dueDate: t.date,
          late,
        });
        sent++;
      } catch (err) {
        await prisma.transaction.update({ where: { id: t.id }, data: { [field]: null } });
        console.error("Erro ao enviar aviso de cobrança:", err.code || err.message);
      }
    }
  }
  if (sent) console.log(`Avisos de cobrança enviados: ${sent}`);
  return sent;
}

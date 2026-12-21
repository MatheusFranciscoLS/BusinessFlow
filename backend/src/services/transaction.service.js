import { addMonths } from "date-fns";
import prisma from "../config/prisma.js";

// Contrato recorrente: uma parcela por mês. Só a primeira leva o status escolhido e o anexo.
export function createInstallments(data, total) {
  return prisma.transaction.createMany({
    data: Array.from({ length: total }, (_, i) => ({
      ...data,
      title: `${data.title} (${i + 1}/${total})`,
      date: addMonths(data.date, i),
      status: i === 0 ? data.status : "PENDENTE",
      fileUrl: i === 0 ? data.fileUrl : null,
      installments: total,
    })),
  });
}

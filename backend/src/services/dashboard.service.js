import prisma from "../config/prisma.js";
import { sumMoney, round2 } from "../utils/money.js";

const INCOME_TYPES = ["entrada", "income"];
const OUTCOME_TYPES = ["saida", "outcome"];

// Soma em centavos os lançamentos dos tipos informados.
const totalOf = (list, types) =>
  sumMoney(list.filter((t) => types.includes(t.type)).map((t) => t.amount || t.price || 0));

function getDateFilters(period) {
  const now = new Date();
  let startDate, endDate, prevStartDate, prevEndDate;

  if (period === "hoje") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    endDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );
    prevStartDate = new Date(startDate);
    prevStartDate.setDate(prevStartDate.getDate() - 1);
    prevEndDate = new Date(endDate);
    prevEndDate.setDate(prevEndDate.getDate() - 1);
  } else if (period === "7dias") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    endDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );
    prevStartDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 14,
    );
    prevEndDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 7,
      23,
      59,
      59,
      999,
    );
  } else if (period === "ano") {
    startDate = new Date(now.getFullYear(), 0, 1);
    endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    prevStartDate = new Date(now.getFullYear() - 1, 0, 1);
    prevEndDate = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
  } else if (period === "tudo") {
    startDate = new Date(2000, 0, 1);
    endDate = new Date(now.getFullYear() + 10, 11, 31);
    prevStartDate = startDate;
    prevEndDate = startDate;
  } else {
    // Mês Padrão
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );
    prevStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    prevEndDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
      999,
    );
  }
  return { startDate, endDate, prevStartDate, prevEndDate };
}

// 🔥 Recebe o clientId para aplicar a blindagem
export async function getSummary(companyId, period = "mes", clientId = null) {
  const { startDate, endDate, prevStartDate, prevEndDate } =
    getDateFilters(period);

  const currentWhere = {
    companyId,
    date: { gte: startDate, lte: endDate },
    status: "PAGO",
  };
  const prevWhere = {
    companyId,
    date: { gte: prevStartDate, lte: prevEndDate },
    status: "PAGO",
  };

  // 🔥 Se for cliente, trava a query apenas nos dados dele
  if (clientId) {
    currentWhere.clientId = clientId;
    prevWhere.clientId = clientId;
  }

  // As três consultas não dependem uma da outra: vão juntas ao banco.
  // O cliente do portal não vê a lista de quem está devendo, só o escritório.
  const [currentTransactions, prevTransactions, inadimplentes] = await Promise.all([
    prisma.transaction.findMany({ where: currentWhere }),
    prisma.transaction.findMany({ where: prevWhere }),
    clientId
      ? []
      : prisma.client.findMany({
          where: { companyId, status: "INADIMPLENTE" },
          select: { fullName: true, phone: true },
          take: 4,
        }),
  ]);

  const entradas = totalOf(currentTransactions, INCOME_TYPES);
  const saidas = totalOf(currentTransactions, OUTCOME_TYPES);
  const saldo = round2(entradas - saidas);

  const prevEntradas = totalOf(prevTransactions, INCOME_TYPES);
  const prevSaidas = totalOf(prevTransactions, OUTCOME_TYPES);

  // Variação em relação ao período anterior. Sem período anterior para comparar,
  // não há variação (null), em vez de inventar "100%".
  const growth = (current, previous) =>
    previous === 0
      ? null
      : parseFloat((((current - previous) / previous) * 100).toFixed(1));
  const growthEntradas = growth(entradas, prevEntradas);
  const growthSaidas = growth(saidas, prevSaidas);

  const incomeByCategory = currentTransactions
    .filter((t) => INCOME_TYPES.includes(t.type))
    .reduce((acc, t) => {
      const cat = t.category || "Geral";
      (acc[cat] = acc[cat] || []).push(t.amount || t.price || 0);
      return acc;
    }, {});

  const distribuicao = Object.keys(incomeByCategory)
    .map((key) => ({ name: key, value: sumMoney(incomeByCategory[key]) }))
    .sort((a, b) => b.value - a.value);

  return {
    entradas,
    saidas,
    saldo,
    growthEntradas,
    growthSaidas,
    inadimplentes,
    distribuicao,
  };
}

// 🔥 Recebe clientId e blinda
export async function monthly(companyId, period = "mes", clientId = null) {
  const { startDate, endDate } = getDateFilters(period);
  const where = {
    companyId,
    date: { gte: startDate, lte: endDate },
    status: "PAGO",
  };

  if (clientId) where.clientId = clientId;

  const transactions = await prisma.transaction.findMany({ where });

  const months = Array.from({ length: 12 }, () => ({ entradas: [], saidas: [] }));
  transactions.forEach((t) => {
    const m = t.date.getMonth();
    const value = t.amount || t.price || 0;
    if (INCOME_TYPES.includes(t.type)) months[m].entradas.push(value);
    else months[m].saidas.push(value);
  });
  return months.map((m) => ({ entradas: sumMoney(m.entradas), saidas: sumMoney(m.saidas) }));
}

export async function topClients(companyId, period = "mes") {
  const { startDate, endDate } = getDateFilters(period);
  const transactions = await prisma.transaction.findMany({
    where: {
      companyId,
      type: { in: ["entrada", "income"] },
      status: "PAGO",
      clientId: { not: null },
      date: { gte: startDate, lte: endDate },
    },
    include: { client: true },
  });
  const byClient = transactions.reduce((acc, t) => {
    if (!t.client) return acc;
    acc[t.clientId] = acc[t.clientId] || { clientName: t.client.fullName, values: [] };
    acc[t.clientId].values.push(t.amount || t.price || 0);
    return acc;
  }, {});
  return Object.values(byClient)
    .map(({ clientName, values }) => ({ clientName, total: sumMoney(values) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
}

export async function recent(companyId, period = "mes", clientId = null) {
  const { startDate, endDate } = getDateFilters(period);
  const where = { companyId, date: { gte: startDate, lte: endDate } };

  if (clientId) where.clientId = clientId;

  return prisma.transaction.findMany({
    where,
    orderBy: { date: "desc" },
    take: 5,
  });
}

export async function byCategory(companyId, period) {
  return [];
}

export async function daily(companyId, period) {
  return [];
}

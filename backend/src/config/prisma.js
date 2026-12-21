import { PrismaClient, Prisma } from "@prisma/client";

// O banco guarda dinheiro em Decimal (exato). O resto do código e a API seguem usando número:
// a conversão acontece aqui, uma vez só, na saída do banco.
const toNumbers = (value) => {
  if (Prisma.Decimal.isDecimal(value)) return value.toNumber();
  if (Array.isArray(value)) return value.map(toNumbers);
  if (value?.constructor !== Object) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toNumbers(item)]));
};

const prisma = new PrismaClient().$extends({
  query: { $allOperations: async ({ args, query }) => toNumbers(await query(args)) },
});
export default prisma;

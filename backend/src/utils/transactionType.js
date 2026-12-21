// Os únicos valores que o banco aceita (mesma lista da restrição criada na migração).
export const STATUSES = ["PAGO", "PENDENTE", "ATRASADO", "EM ANÁLISE"];
const TYPES = { entrada: "entrada", income: "entrada", receita: "entrada", saida: "saida", outcome: "saida", expense: "saida", despesa: "saida" };

// "ENTRADA", "income"... viram "entrada". Devolve null se não for um tipo conhecido.
export const normalizeType = (type) => TYPES[String(type).toLowerCase()] ?? null;
export const isIncome = (type) => normalizeType(type) === "entrada";

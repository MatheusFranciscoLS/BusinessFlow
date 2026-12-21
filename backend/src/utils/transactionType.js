// "entrada" é o que o escritório tem a receber. O banco guarda texto livre e já houve
// "entrada", "ENTRADA" e "income": esta é a única forma de perguntar. (Vira enum na etapa do banco.)
export const isIncome = (type) => ["entrada", "income"].includes(String(type).toLowerCase());

// O dia do escritório é o de Brasília (UTC-3, sem horário de verão desde 2019), não o do servidor.
// Devolve o instante deslocado, para usar com os métodos getUTC*.
export const brazilNow = (now = new Date()) => new Date(now.getTime() - 3 * 3600000);

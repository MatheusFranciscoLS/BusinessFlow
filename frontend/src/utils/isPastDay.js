// Vencimento é um dia (AAAA-MM-DD), não um instante: compara com o dia de hoje de quem está na tela.
export const isPastDay = (iso, now = new Date()) => String(iso).slice(0, 10) < now.toLocaleDateString('en-CA');

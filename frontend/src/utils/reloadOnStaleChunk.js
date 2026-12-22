// Depois de uma publicação, os pedaços antigos somem do servidor: recarregar pega a versão nova.
// Só uma vez a cada 30 s, para não entrar em laço se o problema for outro.
export function reloadOnStaleChunk(reload = () => window.location.reload()) {
  const last = Number(sessionStorage.getItem('@BusinessFlow:reloadedAt'));
  if (Date.now() - last < 30000) return;
  sessionStorage.setItem('@BusinessFlow:reloadedAt', String(Date.now()));
  reload();
}

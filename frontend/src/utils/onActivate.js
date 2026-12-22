// Faz um bloco clicável responder a Enter e Espaço, como um botão.
export const onActivate = (action) => (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  action();
};

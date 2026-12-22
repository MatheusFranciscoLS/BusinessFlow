import { findResults } from '.';

const lists = {
  clients: [{ id: 'c1', fullName: 'Açougue Central', document: '123' }],
  transactions: [{ id: 't1', title: 'Aluguel do açougue', clientId: null }],
};

test('acha sem acento e leva à tela já filtrada', () => {
  const groups = findResults('acougue', lists, false);
  expect(groups.map((g) => g.title)).toEqual(['Clientes', 'Lançamentos']);
  expect(groups[0].items[0].to).toBe('/app/clientes?busca=A%C3%A7ougue%20Central');
  expect(groups[1].items[0].to).toContain('&caixa=interno');
});

test('cliente do portal não vê a lista de clientes; uma letra não busca', () => {
  expect(findResults('acougue', lists, true).map((g) => g.title)).toEqual(['Lançamentos']);
  expect(findResults('a', lists, false)).toEqual([]);
});

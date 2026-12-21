import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import CompetenceTable, { competenceSummaryText } from './CompetenceTable';

// react-router-dom 7 usa "exports", que o Jest do react-scripts 5 não resolve: simulamos só o Link.
vi.mock('react-router-dom', () => ({ Link: ({ to, children }) => <a href={to}>{children}</a> }), { virtual: true });

const columns = [
  { key: 'fechamento', label: 'Fechamento' },
  { key: 'das', label: 'DAS' },
  { key: 'dctfweb', label: 'DCTFWeb' },
  { key: 'honorario', label: 'Honorário' },
  { key: 'documentos', label: 'Enviados pelo cliente' },
];
const na = { status: 'na' };
const row = (id, name, cells) => ({ client: { id, name, regime: 'Simples Nacional' }, cells: { dctfweb: na, documentos: { status: 'info', count: 0 }, ...cells } });
const data = {
  columns,
  rows: [
    row('1', 'Padaria Pão Quente', { fechamento: { status: 'fechado' }, das: { status: 'ok' }, honorario: { status: 'ok', reconciled: true } }),
    row('2', 'Oficina Rápida', { fechamento: { status: 'atrasado' }, das: { status: 'atrasado' }, honorario: { status: 'pendente' } }),
    row('3', 'Studio MEI', { fechamento: { status: 'na' }, das: na, honorario: { status: 'ok', reconciled: false } }),
  ],
};

test('cada cliente mostra a situação do fechamento em texto', () => {
  render(<CompetenceTable data={data} />);
  expect(screen.getByText('Fechado')).toBeInTheDocument();
  expect(screen.getByText('Atrasado')).toBeInTheDocument();
  expect(screen.getByText('sem obrigação acompanhada')).toBeInTheDocument();
});

test('honorário pago diz se foi conciliado com o extrato', () => {
  render(<CompetenceTable data={data} />);
  expect(screen.getByText('Pago, conciliado')).toBeInTheDocument();
  expect(screen.getByText('Pago')).toBeInTheDocument();
});

test('quem está atrasado aparece primeiro', () => {
  render(<CompetenceTable data={data} />);
  const names = screen.getAllByRole('rowheader').map((el) => el.textContent);
  expect(names[0]).toContain('Oficina Rápida');
});

test('o resumo conta clientes fechados, em aberto e atrasados', () => {
  const text = competenceSummaryText({ closing: { fechado: 8, aberto: 2, atrasado: 1, na: 1 } });
  expect(text).toBe('8 de 11 clientes fechados, 2 em aberto, 1 atrasado, 1 sem obrigação acompanhada');
  expect(competenceSummaryText({ closing: { fechado: 0, aberto: 0, atrasado: 0, na: 0 } })).toBe('Nenhum cliente ativo');
});

test('com um único cliente, o resumo fica no singular', () => {
  expect(competenceSummaryText({ closing: { fechado: 1, aberto: 0, atrasado: 0, na: 0 } })).toBe('1 de 1 cliente fechado');
  expect(competenceSummaryText({ closing: { fechado: 0, aberto: 1, atrasado: 0, na: 0 } })).toBe('0 de 1 cliente fechado, 1 em aberto');
});

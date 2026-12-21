import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { SWRConfig } from 'swr';
import Competence from './index';
import api from '../../services/api';

jest.mock('react-router-dom', () => ({ Link: ({ to, children }) => <a href={to}>{children}</a> }), { virtual: true });
jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ selectedCompany: { id: 'c1' } }) }));

const na = { status: 'na' };
const row = (id, name, cells) => ({ client: { id, name, regime: 'Simples Nacional' }, cells: { dctfweb: na, documentos: { status: 'info', count: 0 }, ...cells } });
const data = {
  competence: '2026-11',
  columns: [{ key: 'fechamento', label: 'Fechamento' }, { key: 'das', label: 'DAS' }, { key: 'dctfweb', label: 'DCTFWeb' }, { key: 'honorario', label: 'Honorário' }, { key: 'documentos', label: 'Documentos' }],
  rows: [
    row('1', 'Padaria Pão Quente', { fechamento: { status: 'fechado' }, das: { status: 'ok' }, honorario: { status: 'ok' } }),
    row('2', 'Oficina Rápida', { fechamento: { status: 'atrasado' }, das: { status: 'atrasado' }, honorario: { status: 'pendente' } }),
    row('3', 'Açougue Central', { fechamento: { status: 'aberto' }, das: { status: 'pendente' }, honorario: { status: 'pendente' } }),
  ],
  summary: { ok: 1, pendente: 2, atrasado: 1, sem_tarefa: 0, sem_cobranca: 0, closing: { fechado: 1, aberto: 1, atrasado: 1, na: 0 } },
};

const renderIt = () => render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><Competence /></SWRConfig>);
const names = () => screen.getAllByRole('rowheader').map((el) => el.textContent);

beforeEach(() => api.get.mockResolvedValue({ data }));
afterEach(() => jest.clearAllMocks());

test('pede o mês anterior por padrão e mostra o resumo do fechamento', async () => {
  renderIt();
  expect(await screen.findByText('Padaria Pão Quente')).toBeInTheDocument();
  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  expect(api.get).toHaveBeenCalledWith(`/home/competence?month=${prev.getMonth() + 1}&year=${prev.getFullYear()}&c=c1`);
  expect(screen.getByText(/1 de 3 clientes fechados/)).toBeInTheDocument();
});

test('o filtro Atrasados mostra só quem tem obrigação atrasada', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  fireEvent.click(screen.getByRole('button', { name: 'Atrasados' }));
  expect(names()).toHaveLength(1);
  expect(names()[0]).toContain('Oficina Rápida');
});

test('o filtro Pendentes inclui atrasados e em aberto, e esconde quem já fechou', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  expect(names().join(' ')).not.toContain('Padaria');
  expect(names()).toHaveLength(2);
});

test('a busca acha o cliente com ou sem digitar o acento', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  const search = screen.getByPlaceholderText('Buscar cliente');
  for (const typed of ['açougue', 'acougue', 'ACOUGUE cen']) {
    fireEvent.change(search, { target: { value: typed } });
    expect(names()).toHaveLength(1);
    expect(names()[0]).toContain('Açougue Central');
  }
  fireEvent.change(search, { target: { value: 'padaria' } });
  expect(names()[0]).toContain('Padaria');
});

test('navegar para o mês seguinte refaz a consulta com o novo mês', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  const first = api.get.mock.calls[0][0];
  fireEvent.click(screen.getByRole('button', { name: /próxim/i }));
  await screen.findByText('Padaria Pão Quente');
  expect(api.get.mock.calls.some(([url]) => url !== first)).toBe(true);
});

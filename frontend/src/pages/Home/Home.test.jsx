import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { SWRConfig } from 'swr';
import Home from './index';
import api from '../../services/api';

jest.mock('react-router-dom', () => ({ Link: ({ to, children }) => <a href={to}>{children}</a>, useNavigate: () => () => {} }), { virtual: true });
jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn() } }));
let mockAuth;
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));

const overview = {
  month: '2026-12',
  received: 4200,
  receivedGrowth: 12.5,
  receivable: { amount: 1300, count: 2 },
  overdue: { amount: 780, count: 1, clients: ['Oficina Rápida'] },
  closing: { received: 4200, expensesPaid: 1200, result: 3000 },
  todo: [{ kind: 'cobranca', count: 1, text: 'Cobrar Oficina Rápida', link: '/app/financeiro' }],
};
const competence = {
  competence: '2026-11',
  columns: [{ key: 'fechamento', label: 'Fechamento' }, { key: 'honorario', label: 'Honorário' }],
  rows: [{ client: { id: '1', name: 'Padaria Pão Quente', regime: 'Simples Nacional' }, cells: { fechamento: { status: 'fechado' }, honorario: { status: 'ok' }, documentos: { status: 'info', count: 0 } } }],
  summary: { ok: 1, pendente: 0, atrasado: 0, sem_tarefa: 0, sem_cobranca: 0, closing: { fechado: 1, aberto: 0, atrasado: 0, na: 0 } },
};

const renderHome = () => render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><Home /></SWRConfig>);

beforeEach(() => {
  mockAuth = { user: { name: 'Ana Souza (demo)' }, selectedCompany: { id: 'c1' } };
  api.get.mockImplementation((url) => Promise.resolve({ data: url.startsWith('/home/overview') ? overview : competence }));
});
afterEach(() => jest.clearAllMocks());

test('mostra os números do mês, o que fazer hoje e o fechamento', async () => {
  renderHome();
  expect(await screen.findByText('Recebido em dezembro')).toBeInTheDocument();
  expect(screen.getByText(/\+12,5% em relação ao mês passado/)).toBeInTheDocument();
  expect(screen.getByText('Oficina Rápida')).toBeInTheDocument(); // quem está em atraso
  expect(screen.getByText('Cobrar Oficina Rápida')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Cobrar' })).toHaveAttribute('href', '/app/financeiro');
  expect(screen.getByText('Fechamento de dezembro')).toBeInTheDocument();
});

test('o resumo da competência vem do mês anterior e diz quantos fecharam', async () => {
  renderHome();
  expect(await screen.findByText('Competência de novembro de 2026')).toBeInTheDocument();
  expect(screen.getByText(/1 de 1 cliente fechado/)).toBeInTheDocument();
  expect(screen.getByText('Padaria Pão Quente')).toBeInTheDocument();
});

test('sem pendência, diz que está tudo em dia em vez de lista vazia', async () => {
  api.get.mockImplementation((url) => Promise.resolve({ data: url.startsWith('/home/overview') ? { ...overview, todo: [], overdue: { amount: 0, count: 0, clients: [] } } : competence }));
  renderHome();
  expect(await screen.findByText('Nada pendente por aqui. Bom trabalho!')).toBeInTheDocument();
  expect(screen.getByText('Ninguém em atraso')).toBeInTheDocument();
});

test('sem empresa cadastrada, orienta a cadastrar e não chama a API', () => {
  mockAuth = { user: { name: 'Ana' }, selectedCompany: null };
  renderHome();
  expect(screen.getByText(/Cadastre a primeira empresa/)).toBeInTheDocument();
  expect(api.get).not.toHaveBeenCalled();
});

test('se a API falhar, avisa em vez de ficar em branco', async () => {
  api.get.mockRejectedValue(new Error('fora do ar'));
  renderHome();
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o início');
});

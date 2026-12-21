import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import DocumentRequests from './index';
import api from '../../services/api';

jest.mock('react-router-dom', () => ({ Link: ({ to, children }) => <a href={to}>{children}</a> }), { virtual: true });
jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), patch: jest.fn() }, openProtectedFile: jest.fn() }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ selectedCompany: { id: 'c1' } }) }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const item = (id, label, status) => ({ id, label, status, receivedAt: null, document: null });
const data = {
  reference: '2026-11',
  clientsWithoutRequest: [{ id: 'k3', fullName: 'Studio Bela Forma' }],
  requests: [
    { id: 'r1', client: { id: 'k1', fullName: 'Padaria Pão Quente' }, dueDate: '2026-12-05T12:00:00.000Z', state: 'atrasado', progress: { total: 2, received: 1, pending: 1 }, items: [item('i1', 'Extrato bancário', 'RECEBIDO'), item('i2', 'Folha de pagamento', 'PENDENTE')] },
    { id: 'r2', client: { id: 'k2', fullName: 'Clínica Vida Plena' }, dueDate: null, state: 'completo', progress: { total: 1, received: 1, pending: 0 }, items: [item('i3', 'Extrato bancário', 'RECEBIDO')] },
  ],
};

const renderIt = () => render(<SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><DocumentRequests /></SWRConfig>);

beforeEach(() => { api.get.mockResolvedValue({ data }); api.patch.mockResolvedValue({ data: {} }); });
afterEach(() => jest.clearAllMocks());

test('mostra quem ainda não enviou, com o estado de cada pedido', async () => {
  renderIt();
  expect(await screen.findByText('Padaria Pão Quente')).toBeInTheDocument();
  expect(screen.getByText('Atrasado')).toBeInTheDocument();
  expect(screen.getByText('Completo')).toBeInTheDocument();
  expect(screen.getByText('1 cliente ainda não enviou tudo.')).toBeInTheDocument();
  expect(screen.getByText('Faltam 1 de 2, prazo 05/12')).toBeInTheDocument();
});

test('filtros diretos: Pendentes esconde os completos', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  fireEvent.click(screen.getByRole('button', { name: 'Pendentes' }));
  expect(screen.queryByText('Clínica Vida Plena')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Completos' }));
  expect(screen.queryByText('Padaria Pão Quente')).not.toBeInTheDocument();
  expect(screen.getByText('Clínica Vida Plena')).toBeInTheDocument();
});

test('"Recebi" e "Dispensar" mudam o item pendente', async () => {
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  fireEvent.click(screen.getByRole('button', { name: 'Recebi' }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/document-requests/items/i2', { status: 'RECEBIDO' }));
  fireEvent.click(screen.getByRole('button', { name: 'Dispensar' }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/document-requests/items/i2', { status: 'DISPENSADO' }));
});

test('o novo pedido usa itens comuns e envia a competência da tela', async () => {
  api.post.mockResolvedValue({ data: {} });
  renderIt();
  await screen.findByText('Padaria Pão Quente');
  fireEvent.click(screen.getByRole('button', { name: 'Novo pedido' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Extrato bancário' }));
  fireEvent.click(screen.getByRole('button', { name: '+ Notas fiscais de saída' }));
  fireEvent.click(screen.getByRole('button', { name: 'Criar pedido' }));

  await waitFor(() => expect(api.post).toHaveBeenCalled());
  const [url, body] = api.post.mock.calls[0];
  expect(url).toBe('/document-requests');
  expect(body).toMatchObject({ clientId: 'k3', items: ['Extrato bancário', 'Notas fiscais de saída'] });
  expect(body.reference).toMatch(/^\d{4}-\d{2}$/);
});

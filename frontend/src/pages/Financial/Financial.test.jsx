import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { ThemeProvider } from 'styled-components';
import { theme } from '../../styles/theme';
import Financial from './index';
import api from '../../services/api';

jest.mock('jspdf', () => jest.fn(), { virtual: false });
jest.mock('jspdf-autotable', () => jest.fn());
jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn() }, openProtectedFile: jest.fn() }));
jest.mock('../../components/PixPayment', () => () => <p>codigo pix</p>);
let mockAuth;
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => mockAuth }));

const fee = { id: 't1', title: 'Honorários', amount: 500, type: 'entrada', status: 'PENDENTE', category: 'Serviços', date: '2026-12-10T12:00:00Z', clientId: 'c1', client: { fullName: 'Padaria' }, receiptUrl: 'db:x/r.pdf' };

const renderPage = () => render(<ThemeProvider theme={theme}><SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><Financial /></SWRConfig></ThemeProvider>);

beforeEach(() => {
  mockAuth = { user: { role: 'ADMIN', name: 'Gestor' }, selectedCompany: { id: 'e1' } };
  api.get.mockImplementation((url) => Promise.resolve({ data: url.startsWith('/clients') ? [{ id: 'c1', fullName: 'Padaria' }] : [fee] }));
  api.post.mockResolvedValue({ data: {} });
  api.put.mockResolvedValue({ data: {} });
});
afterEach(() => jest.clearAllMocks());

test('lista a cobrança com situação e comprovante', async () => {
  renderPage();
  expect(await screen.findByText('PENDENTE')).toBeInTheDocument();
  expect(screen.getByTitle('Comprovante do cliente')).toBeInTheDocument();
});

test('editar abre o formulário preenchido e salva no lançamento certo', async () => {
  renderPage();
  fireEvent.click(await screen.findByTitle('Editar'));
  expect(screen.getByDisplayValue('Honorários')).toBeInTheDocument();
  expect(screen.getByDisplayValue('2026-12-10')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Confirmar Lançamento'));
  await waitFor(() => expect(api.put).toHaveBeenCalledWith('/transactions/t1', expect.any(FormData)));
  expect(api.put.mock.calls[0][1].get('type')).toBe('entrada');
});

test('nova transação começa vazia; conciliação e Pix abrem', async () => {
  renderPage();
  await screen.findByText('PENDENTE');
  fireEvent.click(screen.getByText('Nova Transação'));
  expect(screen.getByPlaceholderText('Ex: Honorários Mensais')).toHaveValue('');
  fireEvent.click(screen.getByText('Cancelar'));
  fireEvent.click(screen.getByText('Conciliar Extrato (OFX)'));
  expect(screen.getByText('Conciliação Bancária OFX')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Fechar'));
  fireEvent.click(screen.getByTitle('Pix copia e cola'));
  expect(screen.getByText('codigo pix')).toBeInTheDocument();
});

import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SWRConfig } from 'swr';
import Profile from './index';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ __esModule: true, default: { get: vi.fn(), defaults: { baseURL: '' } } }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { name: 'Ana', email: 'ana@exemplo.com' } }) }));
vi.mock('../../components/TwoFactor', () => ({ default: () => null }));

const data = {
  '/companies': [{ id: '1', name: 'Escritório Modelo' }],
  '/apikeys': [{ id: 'k', name: 'Zapier', key: 'chave-de-teste' }],
};

beforeEach(() => api.get.mockImplementation((url) => Promise.resolve({ data: data[url] || [] })));

test('abre e fecha com Esc as janelas de empresa e de acessos', async () => {
  render(<SWRConfig value={{ provider: () => new Map() }}><Profile /></SWRConfig>);
  expect(await screen.findByText('Zapier')).toBeInTheDocument();

  fireEvent.click(await screen.findByTitle('Editar Estrutura'));
  expect(screen.getByLabelText('Razão Social / Nome de Exibição')).toHaveValue('Escritório Modelo');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  fireEvent.click(screen.getByText('Cadastrar Nova Empresa'));
  expect(screen.getByLabelText('Razão Social / Nome de Exibição')).toHaveValue('');
  fireEvent.keyDown(window, { key: 'Escape' });

  fireEvent.click(screen.getByTitle('Gerir Acessos do Portal do Cliente'));
  expect(await screen.findByText(/Portal do Cliente está vazio/)).toBeInTheDocument();
  expect(screen.getByLabelText('E-mail de Login')).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

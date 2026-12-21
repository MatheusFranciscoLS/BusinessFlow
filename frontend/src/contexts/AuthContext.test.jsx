import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import api from '../services/api';

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    defaults: { headers: {} },
    interceptors: { response: { use: jest.fn(() => 1), eject: jest.fn() } },
  },
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { error: jest.fn() } }));

let auth;
function Probe() {
  auth = useAuth();
  return <span data-testid="empresa">{auth.selectedCompany?.name || 'nenhuma'}</span>;
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  api.defaults.headers = {};
});

describe('entrada na demonstração', () => {
  test('o gestor já entra com a empresa selecionada, sem precisar recarregar a página', async () => {
    api.post.mockResolvedValue({ data: { token: 't', refreshToken: 'r', user: { id: 'u1', role: 'ADMIN' } } });
    api.get.mockResolvedValue({ data: [{ id: 'c1', name: 'Contabilidade Modelo' }] });
    renderProvider();
    await waitFor(() => expect(auth.loading).toBe(false));

    await act(async () => {
      await auth.signInDemo('gestor');
    });

    expect(api.get).toHaveBeenCalledWith('/companies');
    expect(api.defaults.headers['x-company-id']).toBe('c1');
    expect(localStorage.getItem('@BusinessFlow:companyId')).toBe('c1');
    expect(screen.getByTestId('empresa')).toHaveTextContent('Contabilidade Modelo');
  });

  test('o cliente do portal não busca empresas', async () => {
    api.post.mockResolvedValue({ data: { token: 't', user: { id: 'u2', role: 'CLIENT' } } });
    renderProvider();
    await waitFor(() => expect(auth.loading).toBe(false));

    await act(async () => {
      await auth.signInDemo('cliente');
    });

    expect(api.get).not.toHaveBeenCalled();
  });

  test('não herda a empresa de uma sessão anterior', async () => {
    localStorage.setItem('@BusinessFlow:companyId', 'antiga');
    api.post.mockResolvedValue({ data: { token: 't', user: { id: 'u1', role: 'ADMIN' } } });
    api.get.mockResolvedValue({ data: [{ id: 'nova', name: 'Outra' }] });
    renderProvider();
    await waitFor(() => expect(auth.loading).toBe(false));
    api.get.mockClear();

    await act(async () => {
      await auth.signInDemo('gestor');
    });

    expect(localStorage.getItem('@BusinessFlow:companyId')).toBe('nova');
  });
});

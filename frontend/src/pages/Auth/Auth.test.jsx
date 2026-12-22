import '@testing-library/jest-dom/vitest';
import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { SWRConfig } from 'swr';
import Login from './index';
import api from '../../services/api';
import { isApiWaking, retryWhileWaking } from './demoAccess';

const authMock = vi.hoisted(() => ({}));

// react-router-dom 7 usa "exports", que o Jest do react-scripts 5 não resolve: simulamos só o Link.
vi.mock('react-router-dom', () => ({ Link: ({ to, children }) => <a href={to}>{children}</a> }), { virtual: true });
vi.mock('../../services/api', () => ({ __esModule: true, default: { get: vi.fn() } }));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => authMock,
}));
vi.mock('react-hot-toast', () => {
  const toast = vi.fn();
  toast.loading = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.promise = vi.fn();
  return { __esModule: true, default: toast };
});

function renderLogin() {
  return render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <Login />
    </SWRConfig>,
  );
}

describe('Tela de entrada: demonstração independente do estado da API', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

  test('mostra as duas opções enquanto a API ainda não respondeu', () => {
    api.get.mockReturnValue(new Promise(() => {}));
    renderLogin();
    expect(screen.getByText('Como gestor do escritório')).toBeInTheDocument();
    expect(screen.getByText('Como cliente (portal)')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('depois de 3 s sem resposta avisa que o servidor está iniciando e mantém as opções', () => {
    api.get.mockReturnValue(new Promise(() => {}));
    renderLogin();
    act(() => { vi.advanceTimersByTime(3100); });
    expect(screen.getByRole('status')).toHaveTextContent('está iniciando');
    expect(screen.getByText('Como gestor do escritório')).toBeInTheDocument();
  });

  test('se a API falhar, as opções continuam e o aviso aparece', async () => {
    api.get.mockRejectedValue(new Error('Network Error'));
    renderLogin();
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText('Como cliente (portal)')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  test('com a API pronta e demonstração ligada, some o aviso e as opções ficam', async () => {
    api.get.mockResolvedValue({ data: { demoEnabled: true, registrationOpen: false } });
    renderLogin();
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByText('Como gestor do escritório')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('se o servidor disser que a demonstração está desligada, as opções somem', async () => {
    api.get.mockResolvedValue({ data: { demoEnabled: false, registrationOpen: false } });
    renderLogin();
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByText('Como gestor do escritório')).not.toBeInTheDocument();
  });
});

describe('retryWhileWaking', () => {
  const waking = Object.assign(new Error('Network Error'), {});
  const unavailable = Object.assign(new Error('503'), { response: { status: 503 } });
  const invalid = Object.assign(new Error('400'), { response: { status: 400, data: { error: 'x' } } });
  const noWait = () => Promise.resolve();

  test('reconhece servidor acordando (sem resposta, 502, 503, 504) e não confunde com erro real', () => {
    expect(isApiWaking(waking)).toBe(true);
    expect(isApiWaking(unavailable)).toBe(true);
    expect(isApiWaking(invalid)).toBe(false);
  });

  test('tenta de novo até o servidor responder e informa cada espera', async () => {
    const action = vi.fn().mockRejectedValueOnce(waking).mockRejectedValueOnce(unavailable).mockResolvedValue('ok');
    const onWait = vi.fn();
    await expect(retryWhileWaking(action, { wait: noWait, onWait })).resolves.toBe('ok');
    expect(action).toHaveBeenCalledTimes(3);
    expect(onWait).toHaveBeenNthCalledWith(1, 1, 8);
    expect(onWait).toHaveBeenNthCalledWith(2, 2, 8);
  });

  test('não insiste em erro real da API', async () => {
    const action = vi.fn().mockRejectedValue(invalid);
    await expect(retryWhileWaking(action, { wait: noWait })).rejects.toBe(invalid);
    expect(action).toHaveBeenCalledTimes(1);
  });

  test('desiste depois do limite de tentativas', async () => {
    const action = vi.fn().mockRejectedValue(waking);
    await expect(retryWhileWaking(action, { attempts: 3, wait: noWait })).rejects.toBe(waking);
    expect(action).toHaveBeenCalledTimes(3);
  });
});

test('com duas etapas, a senha certa pede o código antes de entrar', async () => {
  api.get.mockResolvedValue({ data: {} });
  authMock.signIn = vi.fn().mockResolvedValue({ twoFactor: true, challenge: 'abc' });
  authMock.signInCode = vi.fn().mockResolvedValue();
  renderLogin();

  fireEvent.change(screen.getByPlaceholderText('contato@empresa.com'), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'senha123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar na Plataforma' }));

  fireEvent.change(await screen.findByLabelText('Código que enviamos para o seu e-mail'), { target: { value: '123456' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Confirmar código' })); });
  expect(authMock.signInCode).toHaveBeenCalledWith('abc', '123456');
});

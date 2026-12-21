import api from './api';

const prepare = (url) => api.interceptors.request.handlers[0].fulfilled({ url, baseURL: 'http://outro/api', headers: {} });

test('só as rotas de sessão levam o cookie', () => {
  expect(prepare('/auth/refresh-token').withCredentials).toBe(true);
  expect(prepare('/auth/login').withCredentials).toBe(true);
  expect(prepare('/auth/config').withCredentials).toBeUndefined();
  expect(prepare('/clients').withCredentials).toBeUndefined();
});

test('na máquina local a sessão fala direto com a API (o proxy é só na Vercel)', () => {
  expect(prepare('/auth/login').baseURL).toBe('http://outro/api');
});

import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { SWRConfig } from 'swr';
import RequestedDocuments from './index';
import api from '../../services/api';
import toast from 'react-hot-toast';

jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const pending = {
  documentRequests: [{
    id: 'r1', reference: '2026-11', dueDate: '2026-12-05T12:00:00.000Z', note: null,
    items: [{ id: 'i1', label: 'Extrato bancário', status: 'RECEBIDO' }, { id: 'i2', label: 'Folha de pagamento', status: 'PENDENTE' }],
  }],
};

const renderIt = (onUploaded) => render(
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}><RequestedDocuments onUploaded={onUploaded} /></SWRConfig>,
);

beforeEach(() => { api.get.mockResolvedValue({ data: pending }); api.post.mockResolvedValue({ data: {} }); });
afterEach(() => jest.clearAllMocks());

test('mostra o que foi pedido: recebido com marca e pendente com botão de envio', async () => {
  renderIt();
  expect(await screen.findByText('Extrato bancário')).toBeInTheDocument();
  expect(screen.getByText('Recebido')).toBeInTheDocument();
  expect(screen.getByText('Enviar arquivo')).toBeInTheDocument();
  expect(screen.getByText(/enviar até 05\/12/)).toBeInTheDocument();
});

test('o arquivo vai ligado ao item pedido', async () => {
  const done = jest.fn();
  renderIt(done);
  const input = await screen.findByLabelText('Enviar arquivo: Folha de pagamento');
  fireEvent.change(input, { target: { files: [new File(['x'], 'folha.pdf', { type: 'application/pdf' })] } });

  await waitFor(() => expect(api.post).toHaveBeenCalled());
  const [url, form] = api.post.mock.calls[0];
  expect(url).toBe('/portal/documents');
  expect(form.get('requestItemId')).toBe('i2');
  expect(form.get('file').name).toBe('folha.pdf');
  await waitFor(() => expect(done).toHaveBeenCalled());
});

test('arquivo acima de 5 MB é recusado antes de enviar', async () => {
  renderIt();
  const input = await screen.findByLabelText('Enviar arquivo: Folha de pagamento');
  const big = new File(['x'], 'grande.pdf');
  Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
  fireEvent.change(input, { target: { files: [big] } });

  expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/5 MB/));
  expect(api.post).not.toHaveBeenCalled();
});

test('sem pedidos, não mostra nada', async () => {
  api.get.mockResolvedValue({ data: { documentRequests: [] } });
  const { container } = renderIt();
  await waitFor(() => expect(api.get).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});

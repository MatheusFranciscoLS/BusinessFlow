import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PixPayment from './index';
import api from '../../services/api';
import toast from 'react-hot-toast';
import QRCode from 'qrcode';

jest.mock('../../services/api', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock('qrcode', () => ({ __esModule: true, default: { toDataURL: jest.fn() } }));

const PAYLOAD = '00020126...6304ABCD';

// O Jest do Create React App zera os mocks a cada teste: a resposta do QR é refeita aqui.
beforeEach(() => { QRCode.toDataURL.mockResolvedValue('data:image/png;base64,AAA'); });
afterEach(() => jest.clearAllMocks());

test('mostra o QR, o código e copia para a área de transferência', async () => {
  api.get.mockResolvedValue({ data: { payload: PAYLOAD, amount: 350.5, receiver: 'Escritório Ana' } });
  const writeText = jest.fn().mockResolvedValue();
  Object.assign(navigator, { clipboard: { writeText } });

  render(<PixPayment transactionId="t1" />);

  expect(await screen.findByAltText('QR Code Pix')).toHaveAttribute('src', 'data:image/png;base64,AAA');
  expect(api.get).toHaveBeenCalledWith('/transactions/t1/pix');
  expect(screen.getByLabelText('Pix copia e cola')).toHaveValue(PAYLOAD);

  fireEvent.click(screen.getByRole('button', { name: 'Copiar código Pix' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(PAYLOAD));
  expect(toast.success).toHaveBeenCalled();
});

test('sem chave cadastrada, mostra o aviso do servidor em vez do código', async () => {
  api.get.mockRejectedValue({ response: { data: { error: 'O escritório ainda não cadastrou a chave Pix.' } } });
  render(<PixPayment transactionId="t2" />);

  expect(await screen.findByRole('alert')).toHaveTextContent('ainda não cadastrou a chave Pix');
  expect(screen.queryByRole('button', { name: 'Copiar código Pix' })).not.toBeInTheDocument();
});

test('se o navegador não deixa copiar, avisa como copiar na mão', async () => {
  api.get.mockResolvedValue({ data: { payload: PAYLOAD, amount: 10, receiver: 'X' } });
  Object.assign(navigator, { clipboard: { writeText: jest.fn().mockRejectedValue(new Error('negado')) } });
  render(<PixPayment transactionId="t3" />);

  fireEvent.click(await screen.findByRole('button', { name: 'Copiar código Pix' }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/Não consegui copiar/)));
});

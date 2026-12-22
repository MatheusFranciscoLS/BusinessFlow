import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { theme } from '../../styles/theme';
import CustomerModal from './CustomerModal';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ __esModule: true, default: { put: vi.fn(() => Promise.resolve({})), post: vi.fn() } }));

test('editar mostra os dados do cliente e salva sem perder nenhum', async () => {
  const onSaved = vi.fn();
  const client = { id: '7', fullName: 'Padaria Modelo', document: '11222333000181', monthlyFee: 1500, status: 'ATIVO', certificateExpiry: '2020-05-10T12:00:00.000Z' };
  render(<ThemeProvider theme={theme}><CustomerModal client={client} companyId="c1" onClose={() => {}} onSaved={onSaved} /></ThemeProvider>);
  expect(screen.getByLabelText('Razão Social / Nome Completo *')).toHaveValue('Padaria Modelo');
  fireEvent.click(screen.getByText('Salvar Dossiê'));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(api.put).toHaveBeenCalledWith('/clients/7', expect.objectContaining({ companyId: 'c1', monthlyFee: 1500, certificateExpiry: '2020-05-10T12:00:00.000Z', taxRegime: 'Simples Nacional' }));
});

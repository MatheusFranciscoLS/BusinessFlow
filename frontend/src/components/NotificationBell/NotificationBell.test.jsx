import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SWRConfig } from 'swr';
import NotificationBell from '.';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ default: { get: vi.fn() } }));

const show = (props) => render(
  <SWRConfig value={{ provider: () => new Map() }}>
    <MemoryRouter><NotificationBell companyId="c1" {...props} /></MemoryRouter>
  </SWRConfig>,
);

test('gestor vê as pendências do dia com link', async () => {
  api.get.mockResolvedValue({ data: { todo: [{ kind: 'cobranca', text: 'Cobrar Ana', link: '/app/financeiro' }] } });
  show({ isClient: false });
  fireEvent.click(await screen.findByRole('button', { name: 'Notificações: 1' }));
  expect(screen.getByRole('link', { name: 'Cobrar Ana' })).toHaveAttribute('href', '/app/financeiro');
});

test('cliente sem pendência vê "Nada pendente"', async () => {
  api.get.mockResolvedValue({ data: { documentRequests: [], documentsToSign: [], unreadDocuments: 0, ticketsWithReply: 0, openTasks: [] } });
  show({ isClient: true });
  fireEvent.click(screen.getByRole('button', { name: 'Notificações: 0' }));
  expect(await screen.findByText('Nada pendente.')).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledWith('/portal/pending');
});

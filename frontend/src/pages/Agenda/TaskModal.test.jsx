import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { theme } from '../../styles/theme';
import TaskModal from './TaskModal';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ __esModule: true, default: { post: vi.fn(() => Promise.resolve({})) } }));

test('cria a tarefa na empresa certa e fecha', async () => {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(<ThemeProvider theme={theme}><TaskModal clients={[]} companyId="c1" onClose={onClose} onSaved={onSaved} /></ThemeProvider>);
  fireEvent.change(screen.getByLabelText('Título da Obrigação'), { target: { value: 'Enviar DAS' } });
  fireEvent.change(screen.getByLabelText('Data de Vencimento'), { target: { value: '2027-01-20' } });
  fireEvent.click(screen.getByText('Salvar no Quadro'));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(api.post).toHaveBeenCalledWith('/tasks', expect.objectContaining({ title: 'Enviar DAS', companyId: 'c1', installments: 1 }));
  expect(onClose).toHaveBeenCalled();
});

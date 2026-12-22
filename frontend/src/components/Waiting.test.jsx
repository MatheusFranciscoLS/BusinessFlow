import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Waiting } from './ui';
import NoCompany from './NoCompany';

const show = (error) => render(<Waiting error={error}><p>Carregando</p></Waiting>);

test('sem erro mostra o carregando; com erro oferece tentar de novo', () => {
  show(undefined);
  expect(screen.getByText('Carregando')).toBeInTheDocument();
  show(new Error('rede'));
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
});

test('sem permissão mostra o motivo, sem culpar o servidor', () => {
  show({ response: { status: 403, data: { error: 'Ação restrita aos sócios do escritório.' } } });
  expect(screen.getByRole('alert')).toHaveTextContent('restrita aos sócios');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('sem empresa leva às Configurações', () => {
  render(<MemoryRouter><NoCompany failed={false} /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Configurações' })).toHaveAttribute('href', '/app/perfil');
});

import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { it, expect } from 'vitest';
import ThemeToggle from '.';

const isDark = () => document.documentElement.classList.contains('tema-escuro');

it('liga o tema escuro, lembra a escolha e volta ao claro ao sair do sistema', () => {
  localStorage.clear();
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole('button', { name: 'Tema escuro' }));
  expect(isDark()).toBe(true);
  cleanup();
  expect(isDark()).toBe(false);
  render(<ThemeToggle />);
  expect(isDark()).toBe(true);
});

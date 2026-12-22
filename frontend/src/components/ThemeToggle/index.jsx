import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { LogoutButton } from '../Layout/styles';

const KEY = 'bf-tema';

// Botão de tema escuro. A escolha fica neste aparelho; o CSS está em styles/global.js.
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem(KEY) === 'escuro');

  useEffect(() => {
    document.documentElement.classList.toggle('tema-escuro', dark);
    localStorage.setItem(KEY, dark ? 'escuro' : 'claro');
    // Fora do sistema (tela de login) volta ao claro.
    return () => document.documentElement.classList.remove('tema-escuro');
  }, [dark]);

  const Icon = dark ? Sun : Moon;
  return (
    <LogoutButton type="button" onClick={() => setDark(!dark)} style={{ color: '#cbd5e1' }}>
      <Icon size={18} /> {dark ? 'Tema claro' : 'Tema escuro'}
    </LogoutButton>
  );
}

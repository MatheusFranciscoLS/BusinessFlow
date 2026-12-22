import { useEffect } from 'react';

// Fecha a janela aberta com a tecla Esc. Passe null quando não houver janela para fechar.
export function useEsc(onClose) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
}

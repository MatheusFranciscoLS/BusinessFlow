import { fireEvent, renderHook } from '@testing-library/react';
import { useEsc } from './useEsc';

test('Esc fecha só enquanto houver janela aberta', () => {
  const onClose = vi.fn();
  const { rerender } = renderHook(({ fn }) => useEsc(fn), { initialProps: { fn: onClose } });
  fireEvent.keyDown(window, { key: 'Enter' });
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
  rerender({ fn: null });
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});

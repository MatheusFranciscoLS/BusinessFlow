import { expect, it } from 'vitest';
import { isPastDay } from './isPastDay';

it('o que vence hoje não está atrasado', () => {
  const now = new Date(2026, 11, 22, 23, 30);
  expect(isPastDay('2026-12-22T00:00:00.000Z', now)).toBe(false);
  expect(isPastDay('2026-12-21T12:00:00.000Z', now)).toBe(true);
});

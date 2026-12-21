import { csvText } from './exportReports';

vi.mock('jspdf', () => ({ default: vi.fn() }));
vi.mock('jspdf-autotable', () => ({ default: vi.fn() }));

test('texto do CSV não vira fórmula nem quebra a coluna', () => {
  expect(csvText('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
  expect(csvText('+55 11')).toBe(`"'+55 11"`);
  expect(csvText('Tarifa "DOC"')).toBe('"Tarifa ""DOC"""');
  expect(csvText('Honorários')).toBe('"Honorários"');
});

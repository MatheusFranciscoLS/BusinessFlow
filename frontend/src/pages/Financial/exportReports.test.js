import { csvText } from './exportReports';

jest.mock('jspdf', () => jest.fn());
jest.mock('jspdf-autotable', () => jest.fn());

test('texto do CSV não vira fórmula nem quebra a coluna', () => {
  expect(csvText('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
  expect(csvText('+55 11')).toBe(`"'+55 11"`);
  expect(csvText('Tarifa "DOC"')).toBe('"Tarifa ""DOC"""');
  expect(csvText('Honorários')).toBe('"Honorários"');
});

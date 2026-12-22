import { csvText, toCsv } from './csv';

test('texto do CSV não vira fórmula nem quebra a coluna', () => {
  expect(csvText('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
  expect(csvText('+55 11')).toBe(`"'+55 11"`);
  expect(csvText('Tarifa "DOC"')).toBe('"Tarifa ""DOC"""');
  expect(csvText('Honorários')).toBe('"Honorários"');
});

test('CSV no formato do Excel em português; número negativo continua número', () => {
  expect(toCsv([['Item', 'Valor'], ['Saldo; mês', -1234.5]])).toBe('"Item";"Valor"\n"Saldo; mês";-1234,50');
});

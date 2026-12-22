// Texto de planilha: entre aspas, com as aspas dobradas; o que começa como fórmula ganha um apóstrofo
// para o Excel mostrar o texto em vez de calcular (a descrição pode vir do extrato do banco).
export function csvText(value) {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}

// Formato do Excel em português: ponto e vírgula separa as colunas e a vírgula é o decimal.
export function toCsv(rows) {
  return rows
    .map((row) => row.map((cell) => (typeof cell === 'number' ? cell.toFixed(2).replace('.', ',') : csvText(cell))).join(';'))
    .join('\n');
}

export function downloadCsv(filename, rows) {
  // O BOM faz o Excel ler os acentos como UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

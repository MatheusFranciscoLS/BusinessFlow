import { exportRows } from './index';

test('exportação do mapa traz o mesmo texto da tela', () => {
  const data = {
    columns: [{ key: 'fechamento', label: 'Fechamento' }, { key: 'documentos', label: 'Documentos' }],
    rows: [{ client: { name: 'Padaria', regime: '' }, cells: { fechamento: { status: 'atrasado' }, documentos: { requested: 3, received: 1 } } }],
  };
  expect(exportRows(data)).toEqual([
    ['Cliente', 'Regime', 'Fechamento', 'Documentos'],
    ['Padaria', 'Regime não informado', 'Atrasado', '1 de 3 recebidos'],
  ]);
});

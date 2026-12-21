import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { StatusChip, Muted, formatDate } from './ui';

// Mapa da competência: clientes nas linhas, entregas do mês nas colunas.
// Cada célula diz a situação em texto (e símbolo), não só em cor.

const Table = styled.table`
  border-collapse: collapse;
  width: 100%;
  min-width: 760px;

  th {
    font-size: 13px;
    font-weight: 600;
    color: #475569;
    text-align: left;
    padding: 10px 10px;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
    background: #ffffff;
  }
  th small { display: block; font-weight: 400; font-size: 12px; color: #64748b; }
  td { padding: 9px 10px; border-bottom: 1px solid #f1f5f9; font-size: 14px; white-space: nowrap; }
  tbody tr:hover td { background: #f8fafc; }
  th:first-child, td:first-child { padding-left: 20px; }
  .client { font-weight: 600; color: #0f172a; white-space: normal; }
  .client small { display: block; font-weight: 400; color: #64748b; font-size: 12.5px; }

  /* Celular: cada cliente vira um cartão, sem rolar para o lado. */
  @media (max-width: 640px) {
    min-width: 0;
    thead { position: absolute; left: -9999px; }
    tbody, tr { display: block; }
    tr { padding: 12px 14px; border-bottom: 1px solid #e2e8f0; }
    th.client { display: block; padding: 0 0 6px; border: 0 !important; font-size: 15px; }
    td { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 5px 0; border: 0; white-space: normal; font-size: 13.5px; }
    td::before { content: attr(data-label); color: #64748b; font-size: 12.5px; }
    td.skip { display: none; }
    td:first-child { padding-left: 0; }
    tbody tr:hover td { background: transparent; }
  }
`;

function obligationCell(cell) {
  switch (cell.status) {
    case 'ok': return <StatusChip tone="ok">Concluída</StatusChip>;
    case 'pendente': return <StatusChip tone="pendente">Vence {formatDate(cell.dueDate)}</StatusChip>;
    case 'atrasado': return <StatusChip tone="atrasado">Atrasada</StatusChip>;
    case 'sem_tarefa': return <StatusChip tone="aviso">Tarefa não gerada</StatusChip>;
    default: return <Muted>não se aplica</Muted>;
  }
}

// "Fechado" = obrigações do regime entregues. Honorário é cobrança e fica em coluna à parte.
function closingCell(cell) {
  switch (cell.status) {
    case 'fechado': return <StatusChip tone="ok">Fechado</StatusChip>;
    case 'aberto': return <StatusChip tone="pendente">Em aberto</StatusChip>;
    case 'atrasado': return <StatusChip tone="atrasado">Atrasado</StatusChip>;
    default: return <Muted>sem obrigação acompanhada</Muted>;
  }
}

function feeCell(cell) {
  switch (cell.status) {
    case 'ok': return <StatusChip tone="ok">{cell.reconciled ? 'Pago, conciliado' : 'Pago'}</StatusChip>;
    case 'pendente': return <StatusChip tone="pendente">A receber</StatusChip>;
    case 'atrasado': return <StatusChip tone="atrasado">Em atraso</StatusChip>;
    case 'sem_cobranca': return <StatusChip tone="aviso">Cobrança não gerada</StatusChip>;
    default: return <Muted>sem honorário</Muted>;
  }
}

function documentsCell(cell) {
  if (cell.requested) {
    const done = cell.received === cell.requested;
    return <StatusChip tone={done ? 'ok' : 'pendente'}>{cell.received} de {cell.requested} recebidos</StatusChip>;
  }
  if (!cell.count) return <Muted>nenhum</Muted>;
  return <StatusChip tone="aviso">{cell.count === 1 ? '1 documento' : `${cell.count} documentos`}</StatusChip>;
}

const RENDER = { fechamento: closingCell, das: obligationCell, dctfweb: obligationCell, honorario: feeCell, documentos: documentsCell };

// Quem precisa de atenção primeiro: atraso, depois o que falta gerar, depois o que está em andamento.
const PRIORITY = { atrasado: 0, sem_tarefa: 1, sem_cobranca: 1, pendente: 2 };
const rowPriority = (row) => Math.min(3, ...Object.values(row.cells).map((cell) => PRIORITY[cell.status] ?? 3));

export default function CompetenceTable({ data, limit }) {
  const sorted = [...data.rows].sort((a, b) => rowPriority(a) - rowPriority(b));
  const rows = limit ? sorted.slice(0, limit) : sorted;

  if (data.rows.length === 0) {
    return <p style={{ padding: '8px 20px 20px', margin: 0, color: '#475569' }}>Nenhum cliente ativo. Cadastre clientes em <Link to="/app/clientes">Clientes</Link> para acompanhar as entregas do mês.</p>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <Table>
        <caption style={{ position: 'absolute', left: -9999 }}>Situação das entregas de cada cliente na competência</caption>
        <thead>
          <tr>
            <th scope="col">Cliente</th>
            {data.columns.map((col) => (
              <th scope="col" key={col.key}>{col.label}{col.due && <small>{col.due}</small>}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.client.id}>
              <th scope="row" className="client" style={{ borderBottom: '1px solid #f1f5f9' }}>
                {row.client.name}
                <small>{row.client.regime || 'Regime não informado'}</small>
              </th>
              {data.columns.map((col) => (
                <td key={col.key} data-label={col.label} className={row.cells[col.key].status === 'na' && col.key !== 'fechamento' ? 'skip' : undefined}>{RENDER[col.key](row.cells[col.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

// "8 de 11 clientes fechados, 2 em aberto, 1 atrasado"
export function competenceSummaryText(summary) {
  const { fechado, aberto, atrasado, na } = summary.closing;
  const total = fechado + aberto + atrasado;
  if (total === 0) return na ? `${na} sem obrigação acompanhada` : 'Nenhum cliente ativo';
  const parts = [`${fechado} de ${total} ${total === 1 ? 'cliente fechado' : 'clientes fechados'}`];
  if (aberto) parts.push(`${aberto} em aberto`);
  if (atrasado) parts.push(atrasado === 1 ? '1 atrasado' : `${atrasado} atrasados`);
  if (na) parts.push(`${na} sem obrigação acompanhada`);
  return parts.join(', ');
}

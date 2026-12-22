import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { loadPdf } from '../../utils/pdf';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import CompetenceTable, { competenceSummaryText, cellText } from '../../components/CompetenceTable';
import { downloadCsv } from '../../utils/csv';
import { Page, PageHeader, Card, SecondaryButton, FilterGroup, FilterButton, Muted, MONTHS } from '../../components/ui';

// Cabeçalho e linhas da exportação: os mesmos clientes que estão na tela (filtro e busca valem).
export function exportRows(data) {
  return [
    ['Cliente', 'Regime', ...data.columns.map((col) => col.label)],
    ...data.rows.map((row) => [row.client.name, row.client.regime || 'Regime não informado', ...data.columns.map((col) => cellText(col.key, row.cells[col.key]))]),
  ];
}

const fetcher = (url) => api.get(url).then((res) => res.data);

// A competência padrão é o mês anterior: é a que o escritório entrega neste mês.
function previousMonth() {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { month: d.getMonth() + 1, year: d.getFullYear() };
}

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendencia', label: 'Pendentes' },
  { id: 'atraso', label: 'Atrasados' },
];

const hasStatus = (row, statuses) => Object.values(row.cells).some((cell) => statuses.includes(cell.status));
// Busca sem diferenciar maiúscula nem acento: quem digita "acougue" acha "Açougue".
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Competence() {
  const { selectedCompany } = useAuth();
  const [period, setPeriod] = useState(previousMonth);
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');

  const { data, error } = useSWR(
    selectedCompany ? `/home/competence?month=${period.month}&year=${period.year}&c=${selectedCompany.id}` : null,
    fetcher,
  );

  const move = (delta) => setPeriod(({ month, year }) => {
    const d = new Date(year, month - 1 + delta, 1);
    return { month: d.getMonth() + 1, year: d.getFullYear() };
  });

  const view = useMemo(() => {
    if (!data) return null;
    const term = plain(search.trim());
    const rows = data.rows.filter((row) => {
      if (term && !plain(row.client.name).includes(term)) return false;
      if (filter === 'atraso') return hasStatus(row, ['atrasado']);
      if (filter === 'pendencia') return hasStatus(row, ['pendente', 'atrasado', 'sem_tarefa', 'sem_cobranca']);
      return true;
    });
    return { ...data, rows };
  }, [data, filter, search]);

  const label = `${MONTHS[period.month - 1]} de ${period.year}`;

  const fileName = (ext) => `Competencia_${period.year}-${String(period.month).padStart(2, '0')}.${ext}`;

  async function exportPdf() {
    const [head, ...body] = exportRows(view);
    const pdf = await loadPdf();
    if (!pdf) return;
    const { jsPDF, autoTable } = pdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(`${selectedCompany.name}: competência de ${label}`, 14, 16);
    autoTable(doc, { head: [head], body, startY: 22, theme: 'grid', styles: { fontSize: 9 }, headStyles: { fillColor: [49, 130, 206] } });
    doc.save(fileName('pdf'));
  }

  return (
    <Page>
      <PageHeader>
        <div>
          <div className="kicker">Mapa da competência</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <SecondaryButton type="button" onClick={() => move(-1)} aria-label="Competência anterior" style={{ padding: '0 12px' }}>‹</SecondaryButton>
            <h1 style={{ margin: '0 6px', fontSize: 'clamp(20px, 6vw, 28px)' }}>{label.charAt(0).toUpperCase() + label.slice(1)}</h1>
            <SecondaryButton type="button" onClick={() => move(1)} aria-label="Próxima competência" style={{ padding: '0 12px' }}>›</SecondaryButton>
          </div>
          <p>Fechado = todas as obrigações do mês entregues. As guias vencem no mês seguinte.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <SecondaryButton type="button" onClick={() => downloadCsv(fileName('csv'), exportRows(view))} disabled={!view?.rows.length}>Excel (CSV)</SecondaryButton>
          <SecondaryButton type="button" onClick={exportPdf} disabled={!view?.rows.length}>PDF</SecondaryButton>
        </div>
      </PageHeader>

      <Card $flush>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px 20px 10px' }}>
          <div>
            <h2>Clientes e entregas</h2>
            {data && <Muted>{competenceSummaryText(data.summary)}</Muted>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <FilterGroup role="group" aria-label="Filtrar clientes">
              {FILTERS.map((f) => (
                <FilterButton key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label}
                </FilterButton>
              ))}
            </FilterGroup>
            <label style={{ flex: '1 1 200px' }}>
              <span style={{ position: 'absolute', left: -9999 }}>Buscar cliente</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente"
                style={{ width: '100%', boxSizing: 'border-box', minHeight: 40, border: '1px solid var(--bd-cbd5e1, #cbd5e1)', borderRadius: 8, padding: '0 12px', font: 'inherit', fontSize: 14 }}
              />
            </label>
          </div>
        </div>
        {error && <p role="alert" style={{ padding: '0 20px 16px', color: 'var(--fg-991b1b, #991b1b)' }}>Não foi possível carregar o mapa. Tente de novo.</p>}
        {!data && !error && <p style={{ padding: '0 20px 16px', color: 'var(--fg-64748b, #64748b)' }}>Carregando...</p>}
        {view && view.rows.length === 0 && data.rows.length > 0 && (
          <p style={{ padding: '4px 20px 20px', margin: 0, color: 'var(--fg-475569, #475569)' }}>Nenhum cliente com esse filtro. Tudo em dia.</p>
        )}
        {view && (view.rows.length > 0 || data.rows.length === 0) && <CompetenceTable data={view} />}
      </Card>
    </Page>
  );
}

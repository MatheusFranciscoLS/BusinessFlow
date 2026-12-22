import React from 'react';
import useSWR from 'swr';
import { useNavigate } from 'react-router-dom';
import { FileSignature, FileText, FileInput, LifeBuoy, CalendarClock, CheckCircle } from 'lucide-react';
import api from '../../services/api';

const fetcher = (url) => api.get(url).then((res) => res.data);

export function pendingItems(data) {
  const requested = (data.documentRequests || []).reduce((sum, r) => sum + r.items.filter((i) => i.status === 'PENDENTE').length, 0);
  return [
    { icon: FileInput, label: requested === 1 ? 'documento pedido pelo escritório' : 'documentos pedidos pelo escritório', count: requested, to: '/app/documentos' },
    { icon: FileSignature, label: data.documentsToSign.length === 1 ? 'documento para assinar' : 'documentos para assinar', count: data.documentsToSign.length, to: '/app/documentos' },
    { icon: FileText, label: data.unreadDocuments === 1 ? 'documento novo para ler' : 'documentos novos para ler', count: data.unreadDocuments, to: '/app/documentos' },
    { icon: LifeBuoy, label: data.ticketsWithReply === 1 ? 'chamado com resposta nova' : 'chamados com resposta nova', count: data.ticketsWithReply, to: '/app/helpdesk' },
    { icon: CalendarClock, label: data.openTasks.length === 1 ? 'tarefa em aberto' : 'tarefas em aberto', count: data.openTasks.length, to: '/app/agenda' },
  ].filter((item) => item.count > 0);
}

const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const day = (date) => new Date(date).toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit' });
const card = { background: 'var(--bg-ffffff, white)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', borderRadius: 12, padding: '16px 20px', marginBottom: 24 };
const title = { margin: '0 0 12px 0', fontSize: 16, color: 'var(--fg-2d3748, #2d3748)' };

// O que o escritório entregou no mês e qual é o próximo vencimento.
function MonthSummary({ month, unpaid = [] }) {
  const today = new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD no fuso do cliente
  const next = unpaid.find((t) => t.date.slice(0, 10) >= today);
  const facts = [
    ['Obrigações e tarefas concluídas', month.tasksDone],
    ['Documentos entregues', month.documents],
    ['Pago ao escritório', money(month.paid)],
    ['Próximo vencimento', next ? `${day(next.date)} · ${money(next.amount)}` : 'Nenhum'],
  ];
  return (
    <div style={card}>
      <h2 style={title}>Resumo do mês</h2>
      <dl style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 32px', margin: 0 }}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt style={{ fontSize: 13, color: 'var(--fg-4a5568, #4a5568)' }}>{label}</dt>
            <dd style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--fg-2d3748, #2d3748)' }}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// "O que falta resolver" do portal do cliente: documentos para assinar ou ler,
// chamados com resposta nova e tarefas em aberto. Os dados vêm só do próprio cliente.
export default function PortalPending() {
  const navigate = useNavigate();
  const { data } = useSWR('/portal/pending', fetcher);
  if (!data) return null;

  const items = pendingItems(data);

  return (
    <>
    <div style={card}>
      <h2 style={title}>O que falta resolver</h2>
      {items.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--fg-38a169, #27774b)', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
          <CheckCircle size={18} /> Tudo em dia por aqui.
        </p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {items.map(({ icon: Icon, label, count, to }) => (
            <button
              key={label}
              onClick={() => navigate(to)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', borderRadius: 8, cursor: 'pointer', color: 'var(--fg-2d3748, #2d3748)', fontSize: 14, textAlign: 'left' }}
            >
              <Icon size={18} color="var(--fg-3182ce, #2563eb)" />
              <strong>{count}</strong> {label}
            </button>
          ))}
        </div>
      )}
    </div>
    {data.month && <MonthSummary month={data.month} unpaid={data.unpaidTransactions} />}
    </>
  );
}

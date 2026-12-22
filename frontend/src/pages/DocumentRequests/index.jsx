import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import api, { openProtectedFile } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  Page, PageHeader, Card, PrimaryButton, SecondaryButton, FilterGroup, FilterButton, StatusChip, Muted, MONTHS, formatDate,
} from '../../components/ui';

const fetcher = (url) => api.get(url).then((res) => res.data);

// Competência padrão: o mês anterior, que é o que o escritório fecha agora.
const refOf = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const previousRef = () => { const now = new Date(); return refOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)); };
const shiftRef = (ref, delta) => { const [y, m] = ref.split('-').map(Number); return refOf(new Date(y, m - 1 + delta, 1)); };
const refLabel = (ref) => { const [y, m] = ref.split('-'); const name = MONTHS[Number(m) - 1]; return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${y}`; };

const COMMON_ITEMS = ['Extrato bancário', 'Notas fiscais de entrada', 'Notas fiscais de saída', 'Folha de pagamento'];

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendentes', label: 'Pendentes' },
  { id: 'completos', label: 'Completos' },
];

const STATE_CHIP = { completo: ['ok', 'Completo'], pendente: ['pendente', 'Pendente'], atrasado: ['atrasado', 'Atrasado'] };
const ITEM_CHIP = { RECEBIDO: ['ok', 'Recebido'], PENDENTE: ['pendente', 'Pendente'], DISPENSADO: ['aviso', 'Dispensado'] };

const smallButton = { minHeight: 40, padding: '0 12px', fontSize: 13.5 };

function NewRequest({ reference, clients, onClose, onCreated }) {
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [dueDate, setDueDate] = useState('');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);

  const addCommon = (label) => setText((current) => (current.split('\n').map((l) => l.trim()).includes(label) ? current : `${current.trim() ? `${current.trim()}\n` : ''}${label}`));

  async function submit(e) {
    e.preventDefault();
    const items = text.split('\n').map((l) => l.trim()).filter(Boolean);
    setSaving(true);
    try {
      await api.post('/document-requests', { clientId, reference, dueDate: dueDate || null, items });
      toast.success('Pedido criado. O cliente vê no portal.');
      onCreated();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Não foi possível criar o pedido.');
    } finally {
      setSaving(false);
    }
  }

  const field = { width: '100%', boxSizing: 'border-box', minHeight: 44, border: '1px solid var(--bd-cbd5e1, #cbd5e1)', borderRadius: 8, padding: '0 12px', font: 'inherit', fontSize: 15, background: 'var(--bg-ffffff, #fff)' };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="novo-pedido" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 50 }} onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} style={{ background: 'var(--bg-ffffff, #fff)', width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto', borderRadius: '16px 16px 0 0', padding: 18, boxSizing: 'border-box' }}>
        <h2 id="novo-pedido" style={{ margin: '0 0 4px', fontSize: 18 }}>Novo pedido de documentos</h2>
        <Muted>{refLabel(reference)}</Muted>

        <label style={{ display: 'block', marginTop: 14, fontWeight: 600, fontSize: 14 }}>
          Cliente
          <select value={clientId} onChange={(e) => setClientId(e.target.value)} style={{ ...field, marginTop: 6 }} required>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
        </label>

        <label style={{ display: 'block', marginTop: 14, fontWeight: 600, fontSize: 14 }}>
          Prazo (opcional)
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ ...field, marginTop: 6 }} />
        </label>

        <label style={{ display: 'block', marginTop: 14, fontWeight: 600, fontSize: 14 }}>
          O que você precisa receber (um por linha)
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} required placeholder="Extrato bancário" style={{ ...field, marginTop: 6, padding: 12, minHeight: 110, resize: 'vertical' }} />
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {COMMON_ITEMS.map((label) => (
            <button key={label} type="button" onClick={() => addCommon(label)} style={{ minHeight: 36, padding: '0 10px', borderRadius: 999, border: '1px solid var(--bd-cbd5e1, #cbd5e1)', background: 'var(--bg-f8fafc, #f8fafc)', font: 'inherit', fontSize: 13, cursor: 'pointer' }}>+ {label}</button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
          <SecondaryButton type="button" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>Cancelar</SecondaryButton>
          <PrimaryButton type="submit" disabled={saving || !clientId} style={{ flex: 2, justifyContent: 'center' }}>{saving ? 'Criando...' : 'Criar pedido'}</PrimaryButton>
        </div>
      </form>
    </div>
  );
}

function RequestCard({ request, onChange }) {
  const [tone, stateLabel] = STATE_CHIP[request.state];
  const { total, received, pending } = request.progress;

  async function setStatus(item, status) {
    try {
      await api.patch(`/document-requests/items/${item.id}`, { status });
      onChange();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Não foi possível alterar o item.');
    }
  }

  return (
    <Card style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ overflowWrap: 'anywhere' }}>{request.client.fullName}</h2>
          <Muted $size="13.5px">
            {pending ? `Faltam ${pending} de ${total}` : `${received} de ${total} recebidos`}
            {request.dueDate ? `, prazo ${formatDate(request.dueDate)}` : ''}
          </Muted>
        </div>
        <StatusChip tone={tone}>{stateLabel}</StatusChip>
      </div>

      <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0 }}>
        {request.items.map((item) => {
          const [itemTone, itemLabel] = ITEM_CHIP[item.status];
          return (
            <li key={item.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', padding: '10px 0', borderTop: '1px solid var(--bd-f1f5f9, #f1f5f9)' }}>
              <span style={{ flex: '1 1 150px', minWidth: 0, fontSize: 14.5, overflowWrap: 'anywhere' }}>{item.label}</span>
              <StatusChip tone={itemTone}>{itemLabel}</StatusChip>
              <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {item.status === 'PENDENTE' && (
                  <>
                    <SecondaryButton type="button" style={smallButton} onClick={() => setStatus(item, 'RECEBIDO')}>Recebi</SecondaryButton>
                    <SecondaryButton type="button" style={smallButton} onClick={() => setStatus(item, 'DISPENSADO')}>Dispensar</SecondaryButton>
                  </>
                )}
                {item.status === 'RECEBIDO' && item.document && (
                  <SecondaryButton type="button" style={smallButton} onClick={() => openProtectedFile(`/documents/${item.document.id}/file`).catch(() => toast.error('Não foi possível abrir o arquivo.'))}>Abrir</SecondaryButton>
                )}
                {item.status !== 'PENDENTE' && (
                  <SecondaryButton type="button" style={smallButton} onClick={() => setStatus(item, 'PENDENTE')}>Reabrir</SecondaryButton>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default function DocumentRequests() {
  const { selectedCompany } = useAuth();
  const [reference, setReference] = useState(previousRef);
  const [filter, setFilter] = useState('todos');
  const [creating, setCreating] = useState(false);

  const { data, error, mutate } = useSWR(selectedCompany ? `/document-requests?reference=${reference}&c=${selectedCompany.id}` : null, fetcher);

  const rows = useMemo(() => {
    if (!data) return [];
    if (filter === 'pendentes') return data.requests.filter((r) => r.state !== 'completo');
    if (filter === 'completos') return data.requests.filter((r) => r.state === 'completo');
    return data.requests;
  }, [data, filter]);

  const waiting = data ? data.requests.filter((r) => r.state !== 'completo').length : 0;

  return (
    <Page>
      <PageHeader>
        <div>
          <div className="kicker">Pedidos de documentos</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <SecondaryButton type="button" aria-label="Competência anterior" onClick={() => setReference((r) => shiftRef(r, -1))} style={{ padding: '0 12px' }}>‹</SecondaryButton>
            <h1 style={{ margin: '0 6px', fontSize: 'clamp(20px, 6vw, 28px)' }}>{refLabel(reference)}</h1>
            <SecondaryButton type="button" aria-label="Próxima competência" onClick={() => setReference((r) => shiftRef(r, 1))} style={{ padding: '0 12px' }}>›</SecondaryButton>
          </div>
          <p>{data ? (waiting ? `${waiting} ${waiting === 1 ? 'cliente ainda não enviou' : 'clientes ainda não enviaram'} tudo.` : data.requests.length ? 'Todos enviaram o que foi pedido.' : 'Nenhum pedido nesta competência.') : ' '}</p>
        </div>
        <PrimaryButton type="button" onClick={() => setCreating(true)} disabled={!data || data.clientsWithoutRequest.length === 0}>Novo pedido</PrimaryButton>
      </PageHeader>

      <FilterGroup role="group" aria-label="Filtrar pedidos" style={{ maxWidth: 420 }}>
        {FILTERS.map((f) => <FilterButton key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</FilterButton>)}
      </FilterGroup>

      {error && <Card role="alert" style={{ marginTop: 12 }}>Não foi possível carregar os pedidos. Tente de novo.</Card>}
      {!data && !error && <p style={{ color: 'var(--fg-64748b, #64748b)' }}>Carregando...</p>}

      {data && rows.length === 0 && (
        <Card style={{ marginTop: 12 }}>
          <p style={{ margin: 0, color: 'var(--fg-475569, #475569)' }}>
            {data.requests.length === 0
              ? 'Ainda não há pedidos nesta competência. Toque em "Novo pedido" para listar o que cada cliente precisa enviar.'
              : 'Nenhum pedido com esse filtro.'}
          </p>
        </Card>
      )}

      {rows.map((request) => <RequestCard key={request.id} request={request} onChange={() => mutate()} />)}

      {data && data.requests.length > 0 && data.clientsWithoutRequest.length > 0 && (
        <p style={{ marginTop: 16 }}><Muted>{data.clientsWithoutRequest.length} {data.clientsWithoutRequest.length === 1 ? 'cliente ativo sem pedido' : 'clientes ativos sem pedido'} nesta competência.</Muted></p>
      )}

      {creating && data && (
        <NewRequest reference={reference} clients={data.clientsWithoutRequest} onClose={() => setCreating(false)} onCreated={() => { setCreating(false); mutate(); }} />
      )}
    </Page>
  );
}

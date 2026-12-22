import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import api from '../../services/api';

const fetcher = (url) => api.get(url).then((res) => res.data);
// Sem diferenciar maiúscula nem acento: quem digita "acougue" acha "Açougue".
const plain = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const to = (page, term, extra = '') => `${page}?busca=${encodeURIComponent(term)}${extra}`;

export function findResults(term, { clients, documents, transactions, tasks, tickets }, isClient) {
  const wanted = plain(term.trim());
  if (wanted.length < 2) return [];
  const group = (title, list, texts, toItem) => {
    const items = (list || []).filter((x) => texts(x).some((t) => plain(t).includes(wanted))).slice(0, 5).map(toItem);
    return items.length ? { title, items } : null;
  };
  return [
    isClient ? null : group('Clientes', clients, (c) => [c.fullName, c.document, c.email], (c) => ({ id: c.id, text: c.fullName, detail: c.document, to: to('/app/clientes', c.fullName) })),
    group('Documentos', documents, (d) => [d.name, d.client?.fullName], (d) => ({ id: d.id, text: d.name, detail: d.client?.fullName, to: to('/app/documentos', d.name) })),
    group('Lançamentos', transactions, (t) => [t.title, t.client?.fullName], (t) => ({ id: t.id, text: t.title, detail: t.client?.fullName, to: to('/app/financeiro', t.title, !isClient && !t.clientId ? '&caixa=interno' : '') })),
    group('Tarefas', tasks, (t) => [t.title], (t) => ({ id: t.id, text: t.title, to: '/app/agenda' })),
    group('Chamados', tickets, (t) => [t.subject, t.client?.fullName], (t) => ({ id: t.id, text: t.subject, detail: t.client?.fullName, to: '/app/helpdesk' })),
  ].filter(Boolean);
}

// Só busca as listas quando a janela está aberta. Usa as mesmas rotas das telas, então cada um só vê o que já podia ver.
// shortcut: filtra no navegador; com milhares de registros, criar uma rota de busca no servidor.
function SearchDialog({ isClient, user, companyId, onClose }) {
  const [term, setTerm] = useState('');
  const who = `?companyId=${companyId}&role=${user?.role}&userEmail=${user?.email}`;
  const lists = {
    clients: useSWR(isClient ? null : `/clients?companyId=${companyId}`, fetcher),
    documents: useSWR(`/documents${who}`, fetcher),
    transactions: useSWR(`/transactions?companyId=${companyId}`, fetcher),
    tasks: useSWR(`/tasks?companyId=${companyId}`, fetcher),
    tickets: useSWR(`/tickets${who}`, fetcher),
  };
  const groups = findResults(term, Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.data])), isClient);
  const requests = Object.values(lists);
  const loading = requests.some((r) => r.isLoading);
  const failed = requests.some((r) => r.error);

  return createPortal(
    <div onClick={onClose} onKeyDown={(e) => e.key === 'Escape' && onClose()} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '72px 16px', zIndex: 1200 }}>
      <div role="dialog" aria-modal="true" aria-label="Busca" onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 560, maxHeight: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-ffffff, white)', color: 'var(--fg-2d3748, #2d3748)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, borderBottom: '1px solid var(--bd-e2e8f0, #e2e8f0)' }}>
          <input type="search" autoFocus aria-label="Buscar" placeholder="Cliente, documento, lançamento, tarefa..." value={term} onChange={(e) => setTerm(e.target.value)} style={{ flex: 1, minWidth: 0, minHeight: 40, border: '1px solid var(--bd-cbd5e1, #cbd5e1)', borderRadius: 8, padding: '0 12px', fontSize: 16 }} />
          <button type="button" onClick={onClose} aria-label="Fechar busca" style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 8, display: 'flex' }}><X size={20} /></button>
        </div>
        <div style={{ overflowY: 'auto', textAlign: 'left' }}>
          {failed && <p role="alert" style={{ margin: 0, padding: 14, color: 'var(--fg-991b1b, #991b1b)' }}>Parte da busca não carregou. Feche e tente de novo.</p>}
          {groups.map((g) => (
            <section key={g.title}>
              <h3 style={{ margin: 0, padding: '10px 14px 4px', fontSize: 12, textTransform: 'uppercase', color: 'var(--fg-64748b, #64748b)' }}>{g.title}</h3>
              {g.items.map((item) => (
                <Link key={item.id} to={item.to} onClick={onClose} style={{ display: 'block', padding: '8px 14px', color: 'var(--fg-2d3748, #2d3748)', textDecoration: 'none', fontSize: 14 }}>
                  {item.text}
                  {item.detail && <span style={{ display: 'block', color: 'var(--fg-64748b, #64748b)', fontSize: 12.5 }}>{item.detail}</span>}
                </Link>
              ))}
            </section>
          ))}
          {groups.length === 0 && (
            <p style={{ margin: 0, padding: 14, color: 'var(--fg-64748b, #64748b)', fontSize: 14 }}>
              {term.trim().length < 2 ? 'Digite pelo menos 2 letras.' : loading ? 'Procurando...' : 'Nada encontrado.'}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function GlobalSearch(props) {
  const [open, setOpen] = useState(false);
  if (!props.companyId) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Buscar em tudo" style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', padding: 8, display: 'flex' }}>
        <Search size={22} />
      </button>
      {open && <SearchDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

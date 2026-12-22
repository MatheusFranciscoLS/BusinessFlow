import React, { useState } from 'react';
import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../../services/api';
import { pendingItems } from '../PortalPending';

const fetcher = (url) => api.get(url).then((res) => res.data);

// Sininho: junta o que já pede ação. Gestor usa o "Para fazer hoje" do início; cliente, o "O que falta resolver".
// shortcut: não há "lida/não lida" nem histórico; o item some quando a pendência é resolvida.
export default function NotificationBell({ isClient, companyId, align = 'left' }) {
  const [open, setOpen] = useState(false);
  const key = companyId ? (isClient ? '/portal/pending' : `/home/overview?c=${companyId}`) : null;
  const { data, error } = useSWR(key, fetcher, { refreshInterval: 60000 });

  let items = [];
  if (data) {
    items = isClient
      ? pendingItems(data).map((i) => ({ text: `${i.count} ${i.label}`, to: i.to }))
      : data.todo.map((i) => ({ text: i.text, to: i.link }));
  }

  return (
    <div style={{ position: 'relative' }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Notificações: ${items.length}`}
        style={{ position: 'relative', background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', padding: 6, display: 'flex' }}
      >
        <Bell size={20} />
        {items.length > 0 && (
          <span style={{ position: 'absolute', top: -2, right: -2, background: '#ef4444', borderRadius: 10, fontSize: 11, fontWeight: 800, padding: '0 6px' }}>{items.length}</span>
        )}
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', [align]: 0, width: 212, maxHeight: '60vh', overflowY: 'auto', background: 'var(--bg-ffffff, white)', color: 'var(--fg-2d3748, #2d3748)', borderRadius: 10, boxShadow: '0 8px 24px rgba(15,23,42,.35)', zIndex: 1100, fontSize: 14, textAlign: 'left' }}>
          {items.map((item) => (
            <Link key={item.text} to={item.to} onClick={() => setOpen(false)} style={{ display: 'block', padding: '12px 14px', color: 'var(--fg-2d3748, #2d3748)', textDecoration: 'none', borderBottom: '1px solid var(--bd-edf2f7, #edf2f7)' }}>
              {item.text}
            </Link>
          ))}
          {items.length === 0 && (
            <div style={{ padding: '12px 14px' }}>
              {error ? 'Não foi possível carregar.' : data ? 'Nada pendente.' : 'Carregando...'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

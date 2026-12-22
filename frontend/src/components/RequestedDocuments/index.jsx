import React, { useState } from 'react';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Card, StatusChip, Muted, MONTHS, formatDate } from '../ui';

const fetcher = (url) => api.get(url).then((res) => res.data);
const MAX_BYTES = 5 * 1024 * 1024;
const refLabel = (ref) => { const [y, m] = ref.split('-'); return `${MONTHS[Number(m) - 1]} de ${y}`; };

// Portal do cliente: o que o escritório pediu e ainda não chegou, com o envio ligado a cada item.
export default function RequestedDocuments({ onUploaded }) {
  const { data, mutate } = useSWR('/portal/pending', fetcher);
  const [sending, setSending] = useState(null);
  const requests = data?.documentRequests ?? [];
  if (requests.length === 0) return null;

  async function send(item, file) {
    if (!file) return;
    if (file.size > MAX_BYTES) return toast.error('O arquivo passa de 5 MB. Envie um menor.');
    setSending(item.id);
    try {
      const form = new FormData();
      form.append('requestItemId', item.id);
      form.append('file', file);
      await api.post('/portal/documents', form);
      toast.success('Enviado! O escritório já recebeu.');
      await mutate();
      onUploaded?.();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Não foi possível enviar. Tente de novo.');
    } finally {
      setSending(null);
    }
  }

  return (
    <Card aria-labelledby="pedidos" style={{ marginBottom: 20 }}>
      <h2 id="pedidos">Documentos pedidos pelo escritório</h2>
      {requests.map((request) => (
        <div key={request.id} style={{ marginTop: 12 }}>
          <Muted $size="13.5px">
            Competência de {refLabel(request.reference)}{request.dueDate ? `, enviar até ${formatDate(request.dueDate)}` : ''}
          </Muted>
          <ul style={{ listStyle: 'none', margin: '4px 0 0', padding: 0 }}>
            {request.items.map((item) => (
              <li key={item.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 10px', padding: '10px 0', borderTop: '1px solid var(--bd-f1f5f9, #f1f5f9)' }}>
                <span style={{ flex: '1 1 160px', minWidth: 0, fontSize: 15, overflowWrap: 'anywhere' }}>{item.label}</span>
                {item.status === 'RECEBIDO' ? (
                  <StatusChip tone="ok">Recebido</StatusChip>
                ) : (
                  <label style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 16px', borderRadius: 8, background: '#2563eb', color: '#fff', fontWeight: 600, fontSize: 14, cursor: sending === item.id ? 'wait' : 'pointer', opacity: sending === item.id ? 0.7 : 1 }}>
                    {sending === item.id ? 'Enviando...' : 'Enviar arquivo'}
                    <input
                      type="file"
                      disabled={sending === item.id}
                      onChange={(e) => { send(item, e.target.files[0]); e.target.value = ''; }}
                      style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
                      aria-label={`Enviar arquivo: ${item.label}`}
                    />
                  </label>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}

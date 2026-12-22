import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import api from '../../services/api';

// Pix "copia e cola" de uma cobrança. O código vem do servidor (com a chave do escritório);
// o QR é desenhado aqui no navegador, sem mandar nada para site de fora.
export default function PixPayment({ transactionId }) {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let alive = true;
    setState({ loading: true });
    api.get(`/transactions/${transactionId}/pix`)
      .then(async ({ data }) => {
        const qr = await QRCode.toDataURL(data.payload, { width: 220, margin: 1 });
        if (alive) setState({ ...data, qr });
      })
      .catch((err) => alive && setState({ error: err.response?.data?.error || 'Não foi possível gerar o Pix agora. Tente de novo.' }));
    return () => { alive = false; };
  }, [transactionId]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(state.payload);
      toast.success('Código Pix copiado. Cole no app do seu banco.');
    } catch {
      toast.error('Não consegui copiar. Toque no texto, selecione tudo e copie.');
    }
  }

  if (state.loading) return <p role="status" style={{ color: 'var(--fg-718096, #718096)', margin: '16px 0' }}>Gerando o Pix...</p>;
  if (state.error) {
    return (
      <p role="alert" style={{ background: 'var(--bg-fffaf0, #fffaf0)', border: '1px solid var(--bd-fbd38d, #fbd38d)', color: 'var(--fg-7b341e, #7b341e)', padding: 12, borderRadius: 10, fontSize: 14, margin: '16px 0' }}>
        {state.error}
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={copy}
        style={{ width: '100%', minHeight: 48, background: '#38a169', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 16, cursor: 'pointer', marginBottom: 12 }}
      >
        Copiar código Pix
      </button>
      <textarea
        readOnly
        aria-label="Pix copia e cola"
        value={state.payload}
        onFocus={(e) => e.target.select()}
        rows={4}
        style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'monospace', fontSize: 12, padding: 10, borderRadius: 10, border: '1px solid var(--bd-cbd5e0, #cbd5e0)', resize: 'none', marginBottom: 16 }}
      />
      <div style={{ background: '#fff', padding: 12, borderRadius: 16, display: 'inline-block', border: '2px solid #e2e8f0' }}>
        <img src={state.qr} alt="QR Code Pix" width={220} height={220} />
      </div>
      <p style={{ color: 'var(--fg-718096, #718096)', fontSize: 13, margin: '8px 0 0' }}>Para: <strong>{state.receiver}</strong></p>
    </div>
  );
}

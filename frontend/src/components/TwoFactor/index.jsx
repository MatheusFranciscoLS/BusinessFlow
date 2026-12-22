import React, { useState } from 'react';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import api from '../../services/api';

const field = { minHeight: 44, border: '1px solid var(--bd-cbd5e1, #cbd5e1)', borderRadius: 8, padding: '0 12px', fontSize: 16, width: '100%', boxSizing: 'border-box' };

// Liga e desliga a verificação em duas etapas. Para ligar, pede o código que chegou no e-mail.
export default function TwoFactor() {
  const { data: profile, mutate } = useSWR('/profile', (url) => api.get(url).then((res) => res.data));
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const on = profile.twoFactor;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/two-factor', { enabled: !on, password, code: codeSent ? code : undefined }, { timeout: 30000 });
      if (data.codeSent) {
        setCodeSent(true);
        toast.success(`Enviamos um código para ${profile.email}`);
        return;
      }
      toast.success(data.twoFactor ? 'Verificação em duas etapas ligada.' : 'Verificação em duas etapas desligada.');
      setPassword('');
      setCode('');
      setCodeSent(false);
      await mutate({ ...profile, twoFactor: data.twoFactor }, false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="duas-etapas" style={{ background: 'var(--bg-ffffff, white)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
      <h2 id="duas-etapas" style={{ margin: '0 0 6px', fontSize: 18, color: 'var(--fg-1a202c, #1a202c)' }}>Verificação em duas etapas: {on ? 'ligada' : 'desligada'}</h2>
      <p style={{ margin: '0 0 16px', color: 'var(--fg-4a5568, #4a5568)', fontSize: 14 }}>
        Além da senha, o login pede um código enviado para {profile.email}. Se esse e-mail não for seu de verdade, deixe desligada.
      </p>
      <form onSubmit={submit} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <label style={{ flex: '1 1 200px', fontSize: 13, fontWeight: 600, color: 'var(--fg-4a5568, #4a5568)' }}>
          Confirme sua senha
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} style={field} />
        </label>
        {codeSent && (
          <label style={{ flex: '1 1 160px', fontSize: 13, fontWeight: 600, color: 'var(--fg-4a5568, #4a5568)' }}>
            Código recebido
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} style={field} />
          </label>
        )}
        <button type="submit" disabled={busy} style={{ minHeight: 44, padding: '0 20px', borderRadius: 8, border: 'none', background: '#2563eb', color: 'white', fontWeight: 700, cursor: 'pointer' }}>
          {busy ? 'Aguarde...' : on ? 'Desligar' : codeSent ? 'Confirmar e ligar' : 'Enviar código'}
        </button>
      </form>
    </section>
  );
}

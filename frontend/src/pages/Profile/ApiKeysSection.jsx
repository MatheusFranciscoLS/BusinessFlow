import React, { useState } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Trash2, Plus, Key, Copy, ShieldCheck } from 'lucide-react';
import { ProfileCard, ActionButton, SectionTitle } from './styles';
import { Waiting } from '../../components/ui';

const fetcher = (url) => api.get(url).then((res) => res.data);

export default function ApiKeysSection() {
  const { error: keysError, data: apiKeys, mutate: mutateApiKeys } = useSWR('/apikeys', fetcher);
  const [newKeyName, setNewKeyName] = useState('');
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);

  async function handleCreateKey(e) {
    e.preventDefault();
    if (!newKeyName) return toast.error("Dê um nome à integração.");

    setIsGeneratingKey(true);
    const tId = toast.loading("Gerando chave de alta segurança...");

    try {
      await api.post('/apikeys', { name: newKeyName });
      toast.success("Chave gerada com sucesso!", { id: tId });
      setNewKeyName('');
      mutateApiKeys();
    } catch (error) {
      toast.error("Erro ao gerar chave.", { id: tId });
    } finally {
      setIsGeneratingKey(false);
    }
  }

  async function handleRevokeKey(id) {
    if (!window.confirm("Atenção: Sistemas que usam esta chave perderão o acesso imediatamente. Confirmar?")) return;
    try {
      await api.delete(`/apikeys/${id}`);
      toast.success("Chave revogada e destruída.");
      mutateApiKeys();
    } catch (error) {
      toast.error("Erro ao revogar chave.");
    }
  }

  function handleCopyKey(keyString) {
    navigator.clipboard.writeText(keyString);
    toast.success("Chave copiada para a área de transferência!");
  }

  return (
    <>
      {/* ========================================== */}
      {/* 3. INTEGRAÇÕES E CHAVES DE API (NOVO) */}
      {/* ========================================== */}
      <SectionTitle style={{ fontSize: 22, fontWeight: 700, color: 'var(--fg-1a202c, #1a202c)', marginBottom: 24, marginTop: 40, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Key size={28} color="var(--fg-3182ce, #2563eb)" />
        Chaves de API e Integrações
      </SectionTitle>

      <ProfileCard style={{ padding: '32px', border: '1px solid var(--bd-edf2f7, #edf2f7)', borderRadius: 12 }}>
        <div style={{ background: 'var(--bg-ffffff, white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', marginBottom: '32px' }}>
          <h2 style={{ marginTop: 0, fontSize: 18, color: 'var(--fg-4a5568, #4a5568)' }}>Nova Integração</h2>
          <p style={{ color: 'var(--fg-718096, #5a6678)', fontSize: '14px', marginBottom: '16px' }}>
            Gere chaves secretas para conectar o BusinessFlow ao Zapier, Make, ou outros ERPs externos.
          </p>

          <form onSubmit={handleCreateKey} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <input
              placeholder="Ex: Integração com Zapier"
              value={newKeyName}
              onChange={e => setNewKeyName(e.target.value)}
              style={{ flex: 1, minWidth: '200px', padding: '12px', borderRadius: '8px', border: '1px solid var(--bd-cbd5e0, #cbd5e0)', outline: 'none' }}
            />
            <ActionButton
              type="submit"
              disabled={isGeneratingKey}
              style={{ background: '#2563eb', padding: '0 24px', display: 'flex', alignItems: 'center', gap: '8px', height: '48px' }}
            >
              <Plus size={18} /> {isGeneratingKey ? 'Gerando...' : 'Gerar Chave'}
            </ActionButton>
          </form>
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          {!apiKeys ? (
            <Waiting error={keysError}><p style={{ color: 'var(--fg-a0aec0, #66748a)' }}>Carregando chaves...</p></Waiting>
          ) : apiKeys.length === 0 ? (
            <p style={{ color: 'var(--fg-a0aec0, #66748a)' }}>Nenhuma chave ativa no momento.</p>
          ) : (
            apiKeys.map(k => (
              <div key={k.id} style={{ background: 'var(--bg-f8fafc, #f8fafc)', padding: '20px', borderRadius: '12px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h3 style={{ margin: '0 0 8px 0', color: 'var(--fg-2d3748, #2d3748)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={16} color="var(--fg-38a169, #27774b)" /> {k.name}
                  </h3>
                  <div style={{ background: 'var(--bg-ffffff, white)', padding: '8px 12px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', letterSpacing: '1px' }}>
                    {k.key}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" onClick={() => handleCopyKey(k.key)} style={{ background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', border: '1px solid var(--bd-bee3f8, #bee3f8)', padding: '10px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }} title="Copiar Chave">
                    <Copy size={18} />
                  </button>
                  <button type="button" onClick={() => handleRevokeKey(k.id)} style={{ background: 'var(--bg-fff5f5, #fff5f5)', color: 'var(--fg-e53e3e, #c53030)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: '10px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }} title="Revogar Acesso">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ProfileCard>
    </>
  );
}

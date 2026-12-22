import React, { useState } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Trash2, Key, X, Shield, Users } from 'lucide-react';
import { FormGrid, FormGroup, FormRow, ModalOverlay, ModalContent, ModalActions } from './styles';
import { Waiting } from '../../components/ui';
import { useEsc } from '../../utils/useEsc';

const fetcher = (url) => api.get(url).then((res) => res.data);

export default function AccessModal({ company, onClose }) {
  const [accessForm, setAccessForm] = useState({ name: '', email: '', password: '' });
  const { error: accessesError, data: clientAccesses, mutate: mutateAccesses } = useSWR(`/auth/client-account/${company.id}`, fetcher);
  useEsc(onClose);

  async function handleGenerateAccess(e) {
    e.preventDefault();
    const tId = toast.loading('Gerando credenciais...');
    try {
      await api.post('/auth/client-account', { ...accessForm, companyId: company.id });
      toast.success('Acesso concedido com sucesso!', { id: tId });
      setAccessForm({ name: '', email: '', password: '' });
      mutateAccesses();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao gerar acesso.', { id: tId });
    }
  }

  async function handleRevokeAccess(userId) {
    if (!window.confirm("Atenção: Tem certeza que deseja revogar o acesso deste cliente? Ele não poderá mais entrar no Portal do Cliente.")) return;
    const tId = toast.loading('Revogando o acesso...');
    try {
      await api.delete(`/auth/client-account/${userId}`);
      toast.success('Acesso bloqueado com sucesso!', { id: tId });
      mutateAccesses();
    } catch (err) {
      toast.error('Erro ao revogar o acesso.', { id: tId });
    }
  }

  return (
    <ModalOverlay role="dialog" aria-modal="true" aria-label="Acessos do portal do cliente">
      <ModalContent style={{ maxWidth: 650, background: 'var(--bg-f8fafc, #f8fafc)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
          <div>
            <h2 style={{ margin: '0 0 8px 0', color: 'var(--fg-1a202c, #1a202c)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Key color="var(--fg-3182ce, #2563eb)" /> Gestão de Acessos
            </h2>
            <p style={{ margin: 0, color: 'var(--fg-718096, #718096)' }}>
              Controle quem pode entrar no Portal do Cliente da empresa <strong>{company.name}</strong>.
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg-ffffff, white)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', padding: 8, borderRadius: 8, cursor: 'pointer' }}>
            <X size={20} color="var(--fg-a0aec0, #a0aec0)" />
          </button>
        </div>

        <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', marginBottom: 32 }}>
          <h3 style={{ fontSize: 13, color: 'var(--fg-4a5568, #4a5568)', marginBottom: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={16} /> Pessoas com Acesso Liberado
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 250, overflowY: 'auto' }}>
            {!clientAccesses ? (
              <Waiting error={accessesError}><p style={{ fontSize: 14, color: 'var(--fg-a0aec0, #a0aec0)', textAlign: 'center', padding: 20 }}>Carregando base de segurança...</p></Waiting>
            ) : clientAccesses.length === 0 ? (
              <p style={{ color: 'var(--fg-a0aec0, #a0aec0)', fontSize: 14, margin: 0, textAlign: 'center', padding: 30, background: 'var(--bg-f7fafc, #f7fafc)', borderRadius: 8, border: '1px dashed var(--bd-cbd5e0, #cbd5e0)' }}>
                O Portal do Cliente está vazio. Gere as credenciais abaixo para os sócios desta empresa.
              </p>
            ) : (
              clientAccesses.map(client => (
                <div key={client.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-f8fafc, #f8fafc)', padding: '16px 20px', borderRadius: 8, border: '1px solid var(--bd-e2e8f0, #e2e8f0)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16 }}>
                      {client.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong style={{ display: 'block', fontSize: 15, color: 'var(--fg-2d3748, #2d3748)' }}>{client.name}</strong>
                      <span style={{ fontSize: 13, color: 'var(--fg-718096, #718096)' }}>{client.email}</span>
                    </div>
                  </div>
                  <button onClick={() => handleRevokeAccess(client.id)} title="Revogar e Expulsar do Sistema" style={{ background: 'var(--bg-ffffff, white)', color: 'var(--fg-e53e3e, #e53e3e)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: '10px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(229, 62, 62, 0.1)' }}>
                    <Trash2 size={18} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)' }}>
          <h3 style={{ fontSize: 13, color: 'var(--fg-4a5568, #4a5568)', marginBottom: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={16} /> Autorizar Nova Pessoa
          </h3>
          <form onSubmit={handleGenerateAccess}>
            <FormGrid>
              <FormGroup>
                <label htmlFor="perfil-nome-do-socio">Nome do Sócio / Funcionário</label>
                <input id="perfil-nome-do-socio" value={accessForm.name} onChange={e => setAccessForm({ ...accessForm, name: e.target.value })} required placeholder="Ex: João da Silva" />
              </FormGroup>
              <FormRow $gap="16px">
                <FormGroup>
                  <label htmlFor="perfil-e-mail-login">E-mail de Login</label>
                  <input id="perfil-e-mail-login" type="email" value={accessForm.email} onChange={e => setAccessForm({ ...accessForm, email: e.target.value })} required placeholder="cliente@email.com" />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="perfil-definir-senha-inicial">Definir Senha Inicial</label>
                  <input id="perfil-definir-senha-inicial" type="password" value={accessForm.password} onChange={e => setAccessForm({ ...accessForm, password: e.target.value })} required placeholder="Mínimo 6 caracteres" />
                </FormGroup>
              </FormRow>
            </FormGrid>
            <ModalActions style={{ marginTop: 24 }}>
              <button type="submit" className="save" style={{ background: '#2563eb', width: '100%', padding: '16px', fontSize: 16 }}>
                Gerar e Enviar Credenciais de Acesso
              </button>
            </ModalActions>
          </form>
        </div>
      </ModalContent>
    </ModalOverlay>
  );
}

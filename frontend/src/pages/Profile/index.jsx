import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Upload, Trash2, Building2, Plus, Edit, Key, X, Shield, Users, FileText, Copy, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import TwoFactor from '../../components/TwoFactor';
import {
  Container, ProfileCard, AvatarSection, FormGrid, FormGroup, ActionButton,
  SectionTitle, CompanyList, CompanyItem, AddButton, ModalOverlay, ModalContent, ModalActions,
  FormRow
} from './styles';
import { maskCPFOrCNPJ } from '../../utils/masks';
import { PageHeader, Waiting } from '../../components/ui';
import { useEsc } from '../../utils/useEsc';

const fetcher = url => api.get(url).then(res => res.data);

export default function Profile() {
  const { user, updateUserData, signOut } = useAuth();

  // -- ESTADOS DO PERFIL DO GESTOR --
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);

  // -- ESTADOS DE EMPRESAS DA AGÊNCIA --
  const { error: companiesError, data: userCompanies, mutate: mutateCompanies } = useSWR('/companies', fetcher);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState(null);
  const [companyName, setCompanyName] = useState('');
  const [companyDocument, setCompanyDocument] = useState('');
  const [companyPixKey, setCompanyPixKey] = useState('');
  const [companyReminders, setCompanyReminders] = useState(false);

  // -- ESTADOS DE ACESSOS (RBAC / PORTAL DO CLIENTE) --
  const [activeCompanyForAccess, setActiveCompanyForAccess] = useState(null);
  useEsc(isCompanyModalOpen || activeCompanyForAccess ? () => { setIsCompanyModalOpen(false); setActiveCompanyForAccess(null); } : null);
  const [accessForm, setAccessForm] = useState({ name: '', email: '', password: '' });
  const { error: accessesError, data: clientAccesses, mutate: mutateAccesses } = useSWR(
    activeCompanyForAccess ? `/auth/client-account/${activeCompanyForAccess.id}` : null,
    fetcher
  );

  // -- ESTADOS DE CHAVES DE API E INTEGRAÇÕES --
  const { error: keysError, data: apiKeys, mutate: mutateApiKeys } = useSWR('/apikeys', fetcher);
  const [newKeyName, setNewKeyName] = useState('');
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setAgencyName(user.agencyName || '');
      if (user.avatarUrl) {
        setPreview(`${api.defaults.baseURL.replace('/api', '')}${user.avatarUrl}`);
      }
    }
  }, [user]);

  function handleAvatarChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setPreview(URL.createObjectURL(file));
    setRemoveAvatar(false);
  }

  function handleRemoveAvatar() {
    setAvatar(null);
    setPreview('');
    setRemoveAvatar(true);
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    formData.append('agencyName', agencyName);

    const changingPassword = Boolean(oldPassword && newPassword);
    if (changingPassword) {
      formData.append('oldPassword', oldPassword);
      formData.append('newPassword', newPassword);
    }

    if (avatar) formData.append('avatar', avatar);
    if (removeAvatar) formData.append('removeAvatar', 'true');

    const tId = toast.loading('Atualizando o perfil da agência...');
    try {
      const response = await api.put('/profile', formData);
      if (updateUserData) {
        updateUserData(response.data);
      } else {
        localStorage.setItem('@BusinessFlow:user', JSON.stringify(response.data));
      }

      setOldPassword('');
      setNewPassword('');
      setRemoveAvatar(false);

      if (changingPassword) {
        toast.success('Senha alterada. Entre de novo com a nova senha.', { id: tId });
        setTimeout(signOut, 1500);
        return;
      }
      toast.success('Perfil atualizado com sucesso!', { id: tId });
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao atualizar.', { id: tId });
    }
  }

  function handleOpenNewCompany() {
    setEditingCompanyId(null);
    setCompanyName('');
    setCompanyDocument('');
    setCompanyPixKey('');
    setCompanyReminders(false);
    setIsCompanyModalOpen(true);
  }

  function handleEditCompany(company) {
    setEditingCompanyId(company.id);
    setCompanyName(company.name);
    setCompanyDocument(company.document || '');
    setCompanyPixKey(company.pixKey || '');
    setCompanyReminders(!!company.billingReminders);
    setIsCompanyModalOpen(true);
  }

  async function handleDeleteCompany({ id, name }) {
    const typed = window.prompt(`ATENÇÃO: excluir a empresa apaga para sempre o financeiro, o DRE e as configurações dela.\n\nPara confirmar, digite o nome da empresa: ${name}`);
    if (typed === null) return;
    if (typed.trim() !== name.trim()) return toast.error('O nome não confere. Nada foi excluído.');
    const tId = toast.loading('Excluindo a empresa...');
    try {
      await api.delete(`/companies/${id}`);
      toast.success("Empresa excluída permanentemente!", { id: tId });
      mutateCompanies();
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast.error("Erro ao excluir a empresa.", { id: tId });
    }
  }

  async function handleSaveCompany(e) {
    e.preventDefault();
    const tId = toast.loading('Salvando dados da empresa...');
    try {
      const payload = { name: companyName, document: companyDocument, pixKey: companyPixKey, billingReminders: companyReminders };
      if (editingCompanyId) {
        await api.put(`/companies/${editingCompanyId}`, payload);
      } else {
        await api.post('/companies', payload);
      }
      toast.success('Empresa salva com sucesso!', { id: tId });
      setIsCompanyModalOpen(false);
      mutateCompanies();
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar os dados.', { id: tId });
    }
  }

  async function handleGenerateAccess(e) {
    e.preventDefault();
    const tId = toast.loading('Gerando credenciais...');
    try {
      await api.post('/auth/client-account', { ...accessForm, companyId: activeCompanyForAccess.id });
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

  // --- FUNÇÕES DE API KEYS ---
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
    <Container>
      <PageHeader>
        <div>
          <h1>Minhas Configurações</h1>
          <p>Gerencie a identidade visual do seu Escritório, os acessos das empresas e integrações.</p>
        </div>
      </PageHeader>

      {/* ========================================== */}
      {/* 1. CONFIGURAÇÕES DO PERFIL (WHITE LABEL) */}
      {/* ========================================== */}
      <ProfileCard style={{ marginBottom: 40 }}>
        <form onSubmit={handleProfileSubmit}>
          <AvatarSection style={{ background: 'linear-gradient(135deg, var(--bg-ebf8ff, #ebf8ff) 0%, var(--bg-f7fafc, #f7fafc) 100%)', borderRadius: 12, marginBottom: 32, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', flexDirection: 'row', flexWrap: 'wrap' }}>
            <div className="avatar-container" style={{ borderRadius: '50%', overflow: 'hidden', border: '4px solid var(--bd-ffffff, white)', boxShadow: '0 10px 15px -3px rgba(49,130,206,0.2)', flexShrink: 0 }}>
              {preview ? (
                <img src={preview} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div className="placeholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-ffffff, white)' }}>
                  <Building2 size={50} color="#cbd5e0" strokeWidth={1.5} />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 220px' }}>
              <h3 style={{ margin: 0, color: 'var(--fg-2d3748, #2d3748)', fontSize: 20, fontWeight: 700 }}>Identidade Visual (White Label)</h3>
              <p style={{ margin: 0, color: 'var(--fg-718096, #718096)', fontSize: 14 }}>Esta é a marca oficial que os seus clientes verão no Portal e impressa nos Relatórios Financeiros (PDF).</p>

              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                <label style={{ cursor: 'pointer', background: '#2563eb', color: 'white', padding: '10px 20px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: 8, transition: '0.2s', boxShadow: '0 4px 6px rgba(49, 130, 206, 0.2)' }}>
                  <Upload size={18} /> Subir Nova Logo
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} onChange={handleAvatarChange} />
                </label>

                {preview && (
                  <button type="button" onClick={handleRemoveAvatar} style={{ background: 'var(--bg-fff5f5, #fff5f5)', color: 'var(--fg-e53e3e, #e53e3e)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '700', transition: '0.2s' }}>
                    Remover Marca
                  </button>
                )}
              </div>
            </div>
          </AvatarSection>

          <FormGrid>
            <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-edf2f7, #edf2f7)' }}>
              <h3 style={{ color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={20} color="var(--fg-3182ce, #2563eb)" />
                White Label (Dados da Agência)
              </h3>
              <FormGroup>
                <label htmlFor="perfil-nome-do-escritorio">Nome do Escritório (Será exibido no DRE e PDF)</label>
                <input id="perfil-nome-do-escritorio" value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="Ex: Contabilidade Premium" />
              </FormGroup>
            </div>

            <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-edf2f7, #edf2f7)', marginTop: 24 }}>
              <h3 style={{ color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={20} color="var(--fg-38a169, #38a169)" />
                Segurança do Gestor (Seu Login)
              </h3>
              <FormRow $gap="20px">
                <FormGroup>
                  <label htmlFor="perfil-nome-completo">Nome Completo</label>
                  <input id="perfil-nome-completo" value={name} onChange={e => setName(e.target.value)} required />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="perfil-e-mail-de">E-mail de Acesso</label>
                  <input id="perfil-e-mail-de"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    disabled
                    title="O E-mail principal não pode ser alterado aqui."
                    style={{ background: 'var(--bg-f7fafc, #f7fafc)', cursor: 'not-allowed' }}
                  />
                </FormGroup>
              </FormRow>
              <FormRow $gap="20px" style={{ marginTop: 20, paddingTop: 20, borderTop: '1px dashed var(--bd-e2e8f0, #e2e8f0)' }}>
                <FormGroup>
                  <label htmlFor="perfil-senha-atual">Senha Atual (Deixe em branco para manter)</label>
                  <input id="perfil-senha-atual" type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} placeholder="••••••" />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="perfil-nova-senha">Nova Senha</label>
                  <input id="perfil-nova-senha" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••" />
                </FormGroup>
              </FormRow>
            </div>
          </FormGrid>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
            <ActionButton type="submit" style={{ padding: '16px 32px', fontSize: 16 }}>
              Gravar Alterações do Perfil
            </ActionButton>
          </div>
        </form>
      </ProfileCard>

      <TwoFactor />

      {/* ========================================== */}
      {/* 2. EMPRESAS E CONTROLE DE ACESSOS */}
      {/* ========================================== */}
      <SectionTitle style={{ fontSize: 22, fontWeight: 700, color: 'var(--fg-1a202c, #1a202c)', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Building2 size={28} color="var(--fg-3182ce, #2563eb)" />
        Empresas e Controle de Acessos
      </SectionTitle>

      <ProfileCard style={{ padding: '32px', border: '1px solid var(--bd-edf2f7, #edf2f7)', borderRadius: 12 }}>
        <CompanyList>
          {!userCompanies ? (
            <Waiting error={companiesError}><p style={{ color: 'var(--fg-a0aec0, #a0aec0)', padding: 20, textAlign: 'center' }}>Carregando ecossistema...</p></Waiting>
          ) : userCompanies.map(comp => (
            <CompanyItem key={comp.id}>
              <div className="info" style={{ marginBottom: 20 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                  <Building2 size={24} />
                </div>
                <strong style={{ display: 'block', fontSize: 18, color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, marginBottom: 8, lineHeight: 1.2 }}>{comp.name}</strong>
                <span style={{ fontSize: 13, color: 'var(--fg-718096, #718096)', display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-f7fafc, #f7fafc)', padding: '6px 10px', borderRadius: 6, width: 'fit-content' }}>
                  <FileText size={14} /> {maskCPFOrCNPJ(comp.document) || 'CNPJ Não Cadastrado'}
                </span>
              </div>

              <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center', borderTop: '1px solid var(--bd-edf2f7, #edf2f7)', paddingTop: 16 }}>
                <button type="button" onClick={() => setActiveCompanyForAccess(comp)} title="Gerir Acessos do Portal do Cliente" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '10px', borderRadius: 8, fontWeight: 700, color: 'var(--fg-3182ce, #2563eb)', border: '1px solid var(--bd-bee3f8, #bee3f8)', background: 'var(--bg-ebf8ff, #ebf8ff)', cursor: 'pointer', transition: '0.2s' }}>
                  <Users size={18} /> Acessos
                </button>
                <button type="button" onClick={() => handleEditCompany(comp)} title="Editar Estrutura" style={{ padding: '10px', borderRadius: 8, background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', color: 'var(--fg-4a5568, #4a5568)', cursor: 'pointer', transition: '0.2s' }}>
                  <Edit size={18} />
                </button>
                <button type="button" onClick={() => handleDeleteCompany(comp)} title="Excluir Definitivamente" style={{ padding: '10px', borderRadius: 8, background: 'var(--bg-fff5f5, #fff5f5)', border: '1px solid var(--bd-fed7d7, #fed7d7)', color: 'var(--fg-e53e3e, #e53e3e)', cursor: 'pointer', transition: '0.2s' }}>
                  <Trash2 size={18} />
                </button>
              </div>
            </CompanyItem>
          ))}

          <AddButton type="button" onClick={handleOpenNewCompany}>
            <div style={{ background: 'var(--bg-ffffff, white)', padding: 16, borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: 8 }}>
              <Plus size={32} color="var(--fg-3182ce, #2563eb)" />
            </div>
            Cadastrar Nova Empresa
            <span style={{ fontSize: 13, color: 'var(--fg-718096, #718096)', fontWeight: 500 }}>Adicionar Filial ou Matriz</span>
          </AddButton>
        </CompanyList>
      </ProfileCard>

      {/* ========================================== */}
      {/* 3. INTEGRAÇÕES E CHAVES DE API (NOVO) */}
      {/* ========================================== */}
      <SectionTitle style={{ fontSize: 22, fontWeight: 700, color: 'var(--fg-1a202c, #1a202c)', marginBottom: 24, marginTop: 40, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Key size={28} color="var(--fg-3182ce, #2563eb)" />
        Chaves de API e Integrações
      </SectionTitle>

      <ProfileCard style={{ padding: '32px', border: '1px solid var(--bd-edf2f7, #edf2f7)', borderRadius: 12 }}>
        <div style={{ background: 'var(--bg-ffffff, white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', marginBottom: '32px' }}>
          <h3 style={{ marginTop: 0, color: 'var(--fg-4a5568, #4a5568)' }}>Nova Integração</h3>
          <p style={{ color: 'var(--fg-718096, #718096)', fontSize: '14px', marginBottom: '16px' }}>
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
            <Waiting error={keysError}><p style={{ color: 'var(--fg-a0aec0, #a0aec0)' }}>Carregando chaves...</p></Waiting>
          ) : apiKeys.length === 0 ? (
            <p style={{ color: 'var(--fg-a0aec0, #a0aec0)' }}>Nenhuma chave ativa no momento.</p>
          ) : (
            apiKeys.map(k => (
              <div key={k.id} style={{ background: 'var(--bg-f8fafc, #f8fafc)', padding: '20px', borderRadius: '12px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h4 style={{ margin: '0 0 8px 0', color: 'var(--fg-2d3748, #2d3748)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={16} color="var(--fg-38a169, #38a169)" /> {k.name}
                  </h4>
                  <div style={{ background: 'var(--bg-ffffff, white)', padding: '8px 12px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', letterSpacing: '1px' }}>
                    {k.key}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" onClick={() => handleCopyKey(k.key)} style={{ background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', border: '1px solid var(--bd-bee3f8, #bee3f8)', padding: '10px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }} title="Copiar Chave">
                    <Copy size={18} />
                  </button>
                  <button type="button" onClick={() => handleRevokeKey(k.id)} style={{ background: 'var(--bg-fff5f5, #fff5f5)', color: 'var(--fg-e53e3e, #e53e3e)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: '10px', borderRadius: '8px', cursor: 'pointer', transition: '0.2s' }} title="Revogar Acesso">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ProfileCard>

      {/* ========================================== */}
      {/* MODAIS DO SISTEMA */}
      {/* ========================================== */}
      {isCompanyModalOpen && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Dados da empresa">
          <ModalContent style={{ maxWidth: 500 }}>
            <h2 style={{ marginBottom: 24, color: 'var(--fg-2d3748, #2d3748)' }}>
              {editingCompanyId ? 'Editar Dados da Empresa' : 'Adicionar Nova Empresa'}
            </h2>
            <form onSubmit={handleSaveCompany}>
              <FormGrid>
                <FormGroup>
                  <label htmlFor="perfil-razao-social-nome">Razão Social / Nome de Exibição</label>
                  <input id="perfil-razao-social-nome" value={companyName} onChange={e => setCompanyName(e.target.value)} required placeholder="Ex: BusinessFlow Consultoria" />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="perfil-cnpj">CNPJ</label>
                  <input id="perfil-cnpj"
                    value={companyDocument}
                    onChange={e => setCompanyDocument(maskCPFOrCNPJ(e.target.value))}
                    placeholder="00.000.000/0001-00"
                    maxLength={18}
                  />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="perfil-chave-pix">Chave Pix (para receber honorários)</label>
                  <input id="perfil-chave-pix"
                    value={companyPixKey}
                    onChange={e => setCompanyPixKey(e.target.value)}
                    placeholder="E-mail, CPF/CNPJ, telefone com +55 ou chave aleatória"
                    autoComplete="off"
                  />
                </FormGroup>
                {editingCompanyId && (
                  <FormGroup>
                    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <input type="checkbox" style={{ width: 'auto', marginTop: 3 }} checked={companyReminders} onChange={e => setCompanyReminders(e.target.checked)} />
                      Avisar o cliente por e-mail 3 dias antes e 3 dias depois do vencimento
                    </label>
                  </FormGroup>
                )}
              </FormGrid>
              <ModalActions style={{ marginTop: 32 }}>
                <button type="button" className="cancel" onClick={() => setIsCompanyModalOpen(false)}>Cancelar</button>
                <button type="submit" className="save">Confirmar Estrutura</button>
              </ModalActions>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}

      {activeCompanyForAccess && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Acessos do portal do cliente">
          <ModalContent style={{ maxWidth: 650, background: 'var(--bg-f8fafc, #f8fafc)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
              <div>
                <h2 style={{ margin: '0 0 8px 0', color: 'var(--fg-1a202c, #1a202c)', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Key color="var(--fg-3182ce, #2563eb)" /> Gestão de Acessos
                </h2>
                <p style={{ margin: 0, color: 'var(--fg-718096, #718096)' }}>
                  Controle quem pode entrar no Portal do Cliente da empresa <strong>{activeCompanyForAccess.name}</strong>.
                </p>
              </div>
              <button onClick={() => setActiveCompanyForAccess(null)} style={{ background: 'var(--bg-ffffff, white)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', padding: 8, borderRadius: 8, cursor: 'pointer' }}>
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
      )}

    </Container>
  );
}
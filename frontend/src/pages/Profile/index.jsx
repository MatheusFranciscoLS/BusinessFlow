import React, { useState, useEffect } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Upload, Trash2, Building2, Plus, Edit, Shield, Users, FileText
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import TwoFactor from '../../components/TwoFactor';
import {
  Container, ProfileCard, AvatarSection, FormGrid, FormGroup, ActionButton,
  SectionTitle, CompanyList, CompanyItem, AddButton, FormRow
} from './styles';
import { maskCPFOrCNPJ } from '../../utils/masks';
import { PageHeader, Waiting } from '../../components/ui';
import CompanyModal from './CompanyModal';
import AccessModal from './AccessModal';
import ApiKeysSection from './ApiKeysSection';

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

  // -- EMPRESAS DA AGÊNCIA E ACESSOS DO PORTAL --
  const { error: companiesError, data: userCompanies, mutate: mutateCompanies } = useSWR('/companies', fetcher);
  const [companyModal, setCompanyModal] = useState(null);
  const [activeCompanyForAccess, setActiveCompanyForAccess] = useState(null);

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
              <h2 style={{ margin: 0, color: 'var(--fg-2d3748, #2d3748)', fontSize: 20, fontWeight: 700 }}>Identidade Visual (White Label)</h2>
              <p style={{ margin: 0, color: 'var(--fg-718096, #5a6678)', fontSize: 14 }}>Esta é a marca oficial que os seus clientes verão no Portal e impressa nos Relatórios Financeiros (PDF).</p>

              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                <label style={{ cursor: 'pointer', background: '#2563eb', color: 'white', padding: '10px 20px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: 8, transition: '0.2s', boxShadow: '0 4px 6px rgba(49, 130, 206, 0.2)' }}>
                  <Upload size={18} /> Subir Nova Logo
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ display: 'none' }} onChange={handleAvatarChange} />
                </label>

                {preview && (
                  <button type="button" onClick={handleRemoveAvatar} style={{ background: 'var(--bg-fff5f5, #fff5f5)', color: 'var(--fg-e53e3e, #c53030)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '700', transition: '0.2s' }}>
                    Remover Marca
                  </button>
                )}
              </div>
            </div>
          </AvatarSection>

          <FormGrid>
            <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-edf2f7, #edf2f7)' }}>
              <h2 style={{ color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, fontSize: 18, margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={20} color="var(--fg-3182ce, #2563eb)" />
                White Label (Dados da Agência)
              </h2>
              <FormGroup>
                <label htmlFor="perfil-nome-do-escritorio">Nome do Escritório (Será exibido no DRE e PDF)</label>
                <input id="perfil-nome-do-escritorio" value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="Ex: Contabilidade Premium" />
              </FormGroup>
            </div>

            <div style={{ background: 'var(--bg-ffffff, white)', padding: 24, borderRadius: 12, border: '1px solid var(--bd-edf2f7, #edf2f7)', marginTop: 24 }}>
              <h2 style={{ color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, fontSize: 18, margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={20} color="var(--fg-38a169, #27774b)" />
                Segurança do Gestor (Seu Login)
              </h2>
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
            <Waiting error={companiesError}><p style={{ color: 'var(--fg-a0aec0, #66748a)', padding: 20, textAlign: 'center' }}>Carregando ecossistema...</p></Waiting>
          ) : userCompanies.map(comp => (
            <CompanyItem key={comp.id}>
              <div className="info" style={{ marginBottom: 20 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                  <Building2 size={24} />
                </div>
                <strong style={{ display: 'block', fontSize: 18, color: 'var(--fg-2d3748, #2d3748)', fontWeight: 700, marginBottom: 8, lineHeight: 1.2 }}>{comp.name}</strong>
                <span style={{ fontSize: 13, color: 'var(--fg-718096, #5a6678)', display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-f7fafc, #f7fafc)', padding: '6px 10px', borderRadius: 6, width: 'fit-content' }}>
                  <FileText size={14} /> {maskCPFOrCNPJ(comp.document) || 'CNPJ Não Cadastrado'}
                </span>
              </div>

              <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center', borderTop: '1px solid var(--bd-edf2f7, #edf2f7)', paddingTop: 16 }}>
                <button type="button" onClick={() => setActiveCompanyForAccess(comp)} title="Gerir Acessos do Portal do Cliente" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '10px', borderRadius: 8, fontWeight: 700, color: 'var(--fg-3182ce, #2563eb)', border: '1px solid var(--bd-bee3f8, #bee3f8)', background: 'var(--bg-ebf8ff, #ebf8ff)', cursor: 'pointer', transition: '0.2s' }}>
                  <Users size={18} /> Acessos
                </button>
                <button type="button" onClick={() => setCompanyModal(comp)} title="Editar Estrutura" style={{ padding: '10px', borderRadius: 8, background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', color: 'var(--fg-4a5568, #4a5568)', cursor: 'pointer', transition: '0.2s' }}>
                  <Edit size={18} />
                </button>
                <button type="button" onClick={() => handleDeleteCompany(comp)} title="Excluir Definitivamente" style={{ padding: '10px', borderRadius: 8, background: 'var(--bg-fff5f5, #fff5f5)', border: '1px solid var(--bd-fed7d7, #fed7d7)', color: 'var(--fg-e53e3e, #c53030)', cursor: 'pointer', transition: '0.2s' }}>
                  <Trash2 size={18} />
                </button>
              </div>
            </CompanyItem>
          ))}

          <AddButton type="button" onClick={() => setCompanyModal({})}>
            <div style={{ background: 'var(--bg-ffffff, white)', padding: 16, borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: 8 }}>
              <Plus size={32} color="var(--fg-3182ce, #2563eb)" />
            </div>
            Cadastrar Nova Empresa
            <span style={{ fontSize: 13, color: 'var(--fg-718096, #5a6678)', fontWeight: 500 }}>Adicionar Filial ou Matriz</span>
          </AddButton>
        </CompanyList>
      </ProfileCard>

      <ApiKeysSection />

      {companyModal && (
        <CompanyModal company={companyModal} onClose={() => setCompanyModal(null)} onSaved={mutateCompanies} />
      )}
      {activeCompanyForAccess && (
        <AccessModal company={activeCompanyForAccess} onClose={() => setActiveCompanyForAccess(null)} />
      )}

    </Container>
  );
}

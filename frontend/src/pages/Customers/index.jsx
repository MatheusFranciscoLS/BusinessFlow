import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  Users, Search, Plus, Edit, Trash2, ShieldAlert,
  Building2, DollarSign, Mail, Phone, CalendarClock, Briefcase,
  TrendingUp, AlertTriangle, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  Toolbar, SearchBar,
  Grid, Card, ModalOverlay, ModalContent, FormGroup, ModalActions,
  SummaryGrid, SummaryCard, Avatar, FormRow
} from './styles';
import { Page, PageHeader, PrimaryButton, SecondaryButton, StatusChip, Waiting } from '../../components/ui';

import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { maskCPFOrCNPJ, maskPhone, maskCurrency, unmaskCurrency } from '../../utils/masks';
import { useEsc } from '../../utils/useEsc';

const STATUS_CHIP = {
  ATIVO: { tone: 'ok', label: 'Ativo' },
  INADIMPLENTE: { tone: 'atrasado', label: 'Inadimplente' },
  SUSPENSO: { tone: 'pendente', label: 'Suspenso' },
};

const fetcher = (url) => api.get(url).then(res => res.data);

export default function Clients() {
  const { user, selectedCompany } = useAuth();
  const isClient = user?.role === 'CLIENT';

  const [searchTerm, setSearchTerm] = useState('');
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.has('busca')) setSearchTerm(params.get('busca'));
  }, [params]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [openId, setOpenId] = useState(null); // no celular, o cartão aberto
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEsc(isModalOpen && !isSubmitting ? () => setIsModalOpen(false) : null);
  
  const [isSearchingCnpj, setIsSearchingCnpj] = useState(false); 

  // O NOVO ROBÔ DA RECEITA FEDERAL (BRASIL API)
  async function handleSearchCNPJ() {
    // Limpa a máscara para enviar apenas os números
    const cleanCnpj = form.document.replace(/\D/g, ''); 
    if (cleanCnpj.length !== 14) return toast.error("Digite o CNPJ completo (14 números) para procurar.");

    setIsSearchingCnpj(true);
    const tId = toast.loading("Consultando a Receita Federal...");

    try {
      // Chamada direta do Front-end: Custo ZERO de servidor e altíssima velocidade!
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
      
      if (!response.ok) throw new Error();
      
      const data = await response.json();

      // Injeta os dados magicamente no formulário
      setForm(prev => ({
        ...prev,
        // A busca só preenche o que está vazio: não apaga o que já foi digitado.
        fullName: prev.fullName || data.razao_social || '',
        email: prev.email || data.email || '',
        phone: prev.phone || data.ddd_telefone_1 || ''
      }));

      toast.success("Dados preenchidos magicamente!", { id: tId });
    } catch (error) {
      toast.error("CNPJ não encontrado ou base indisponível.", { id: tId });
    } finally {
      setIsSearchingCnpj(false);
    }
  }
  
  const [form, setForm] = useState({
    fullName: '', document: '', taxRegime: '', monthlyFee: '', 
    status: 'ATIVO', email: '', phone: '', certificateExpiry: ''
  });

  const { error: clientsError, data: clients, mutate } = useSWR(
    !isClient && selectedCompany ? `/clients?companyId=${selectedCompany.id}` : null, 
    fetcher
  );

  const filteredClients = useMemo(() => {
    if (!clients) return [];
    return clients.filter(c => 
      c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.document && c.document.includes(searchTerm))
    );
  }, [clients, searchTerm]);

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

  const crmMetrics = useMemo(() => {
    if (!clients) return { total: 0, mrr: 0, inadimplentes: 0 };
    return clients.reduce((acc, c) => {
      acc.total += 1;
      if (c.status === 'ATIVO') acc.mrr += (c.monthlyFee || 0);
      if (c.status === 'INADIMPLENTE') acc.inadimplentes += 1;
      return acc;
    }, { total: 0, mrr: 0, inadimplentes: 0 });
  }, [clients]);

  // GERA A DATA DE HOJE PARA BLOQUEAR O PASSADO NO INPUT

  function handleOpenNew() {
    setEditingId(null);
    setForm({ fullName: '', document: '', taxRegime: 'Simples Nacional', monthlyFee: '', status: 'ATIVO', email: '', phone: '', certificateExpiry: '' });
    setIsModalOpen(true);
  }

  function handleEdit(client) {
    setEditingId(client.id);
    
    const feeString = client.monthlyFee ? (client.monthlyFee).toFixed(2).replace('.', '') : '0';
    const safeDate = client.certificateExpiry ? client.certificateExpiry.substring(0, 10) : '';

    setForm({
      fullName: client.fullName,
      document: maskCPFOrCNPJ(client.document || ''),
      taxRegime: client.taxRegime || 'Simples Nacional',
      monthlyFee: maskCurrency(feeString), 
      status: client.status,
      email: client.email || '',
      phone: maskPhone(client.phone || ''),
      certificateExpiry: safeDate
    });
    setIsModalOpen(true);
  }

  async function handleDelete(id) {
    if (!window.confirm('Tem certeza? Isso apagará o histórico deste cliente.')) return;
    const tId = toast.loading('Excluindo...');
    try {
      await api.delete(`/clients/${id}`);
      toast.success('Cliente excluído.', { id: tId });
      mutate();
    } catch (err) { toast.error('Erro ao excluir.', { id: tId }); }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (isSubmitting) return; // Bloqueia se já estiver a enviar
    
    setIsSubmitting(true);
    const tId = toast.loading('Salvando dossiê...');
    
    // Converte a data assegurando o meio-dia (UTC) para evitar bugs de fuso horário
    let parsedDate = null;
    if (form.certificateExpiry) {
      parsedDate = new Date(`${form.certificateExpiry}T12:00:00Z`).toISOString();
    }

    const payload = { 
      ...form, 
      companyId: selectedCompany.id,
      monthlyFee: unmaskCurrency(form.monthlyFee), 
      certificateExpiry: parsedDate
    };

    try {
      if (editingId) {
        await api.put(`/clients/${editingId}`, payload);
        toast.success('Cliente atualizado!', { id: tId });
      } else {
        await api.post('/clients', payload);
        toast.success('Cliente registado!', { id: tId });
      }
      setIsModalOpen(false);
      mutate();
    } catch (err) { 
      toast.error('Erro ao salvar.', { id: tId }); 
    } finally {
      setIsSubmitting(false); // Liberta o botão independentemente de sucesso ou erro
    }
  }

  // TELA DE BLOQUEIO PARA CLIENTES
  if (isClient) {
    return (
      <Page style={{ textAlign: 'center', padding: 60 }}>
        <ShieldAlert size={48} color="var(--fg-e53e3e, #e53e3e)" style={{ marginBottom: 16 }} />
        <h2>Acesso Negado</h2>
        <p>A gestão de carteira de clientes é restrita ao escritório contábil.</p>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader>
        <h1>Carteira de Clientes</h1>
        <PrimaryButton type="button" onClick={handleOpenNew}><Plus size={18} /> Novo Cliente</PrimaryButton>
      </PageHeader>

{/* DASHBOARD EXECUTIVO DO CRM */}
      <SummaryGrid>
        <SummaryCard>
          <div className="icon"><Users size={28} /></div>
          <div className="info">
            <div className="label">Total de Contratos</div>
            <div className="value">{crmMetrics.total}</div>
          </div>
        </SummaryCard>
        
        <SummaryCard>
          <div className="icon"><TrendingUp size={28} /></div>
          <div className="info">
            <div className="label">Receita Ativa (MRR)</div>
            <div className="value">{formatCurrency(crmMetrics.mrr)}</div>
          </div>
        </SummaryCard>

        <SummaryCard $danger={crmMetrics.inadimplentes > 0}>
          <div className="icon"><AlertTriangle size={28} /></div>
          <div className="info">
            <div className="label">Inadimplentes</div>
            <div className="value">{crmMetrics.inadimplentes}</div>
          </div>
        </SummaryCard>
      </SummaryGrid>

      <Toolbar>
        <SearchBar style={{ maxWidth: 400 }}>
          <Search size={18} color="var(--fg-a0aec0, #a0aec0)" style={{ marginRight: 8 }} />
          <input placeholder="Procurar por Razão Social ou CNPJ..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </SearchBar>
      </Toolbar>

      {!clients ? (
        <Waiting error={clientsError}><p style={{ color: 'var(--fg-a0aec0, #a0aec0)', textAlign: 'center' }}>Carregando carteira de clientes...</p></Waiting>
      ) : filteredClients.length === 0 ? (
        <p style={{ color: 'var(--fg-a0aec0, #a0aec0)', textAlign: 'center', padding: 40, background: 'var(--bg-ffffff, white)', borderRadius: 12 }}>Nenhum cliente encontrado.</p>
      ) : (
        <Grid>
          {filteredClients.map(client => (
            <Card
              key={client.id}
              data-open={openId === client.id}
              onClick={(e) => { if (!e.target.closest('a, button')) setOpenId(openId === client.id ? null : client.id); }}
            >
<div className="card-header" style={{ gap: 16 }}>
                {/* AVATAR COM A INICIAL DA EMPRESA */}
                <Avatar>{client.fullName.charAt(0).toUpperCase()}</Avatar>
<div style={{ flex: 1, minWidth: 0 }}>
                  <button type="button" className="client-name" aria-expanded={openId === client.id} onClick={() => setOpenId(openId === client.id ? null : client.id)}>
                    {client.fullName} <ChevronDown size={16} />
                  </button>
                  <div className="client-doc" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Building2 size={14} style={{ flexShrink: 0, color: 'var(--fg-a0aec0, #a0aec0)' }} />
                    <span style={{ whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--fg-4a5568, #4a5568)' }}>
                      {maskCPFOrCNPJ(client.document) || 'Sem CNPJ'}
                    </span>
                  </div>
                </div>
                <StatusChip tone={STATUS_CHIP[client.status]?.tone}>{STATUS_CHIP[client.status]?.label || client.status}</StatusChip>
              </div>

              <div className="card-body">
                <div className="info-row extra"><Briefcase size={16} color="var(--fg-718096, #718096)" /> {client.taxRegime || 'Não Informado'}</div>
                <div className="info-row"><DollarSign size={16} color="var(--fg-38a169, #38a169)" /> Honorários: <strong style={{ color: 'var(--fg-38a169, #38a169)' }}>{formatCurrency(client.monthlyFee)}</strong></div>
                <div className="info-row extra"><Mail size={16} color="var(--fg-718096, #718096)" /> {client.email ? <a className="contact" href={`mailto:${client.email}`}>{client.email}</a> : '-'}</div>
                
                <div className="info-row">
                  {client.phone ? (
                    <a
                      className="contact whatsapp"
                      href={`https://api.whatsapp.com/send?phone=55${client.phone.replace(/\D/g, '')}&text=${encodeURIComponent(`Olá, sou do escritório ${selectedCompany?.name || 'de contabilidade'}. Tudo bem?`)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Chamar ${client.fullName} no WhatsApp: ${maskPhone(client.phone)}`}
                    >
                      <WhatsAppIcon style={{ fontSize: 20, color: '#25D366' }} /> {maskPhone(client.phone)}
                    </a>
                  ) : (
                    <><Phone size={16} color="var(--fg-718096, #718096)" /> -</>
                  )}
                </div>
                
                {client.certificateExpiry && (
                  <div className="info-row" style={{ color: 'var(--fg-d69e2e, #d69e2e)', fontWeight: 700, background: 'var(--bg-fffff0, #fffff0)', padding: '8px 12px', borderRadius: 8, marginTop: 4 }}>
                    <CalendarClock size={16} /> e-CNPJ Vence: {new Date(client.certificateExpiry).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                  </div>
                )}
              </div>

              <div className="card-footer">
                <SecondaryButton type="button" onClick={() => handleEdit(client)}><Edit size={16}/> Editar Cadastro</SecondaryButton>
                <SecondaryButton type="button" onClick={() => handleDelete(client.id)} style={{ color: 'var(--fg-b91c1c, #b91c1c)' }}><Trash2 size={16}/> Excluir</SecondaryButton>
              </div>
            </Card>
          ))}
        </Grid>
      )}

      {isModalOpen && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Cadastro de cliente">
          <ModalContent>
            <h2 style={{ marginBottom: 24, color: 'var(--fg-2d3748, #2d3748)', display: 'flex', alignItems: 'center', gap: 8 }}>
              {editingId ? <Edit color="var(--fg-3182ce, #2563eb)" /> : <Plus color="var(--fg-3182ce, #2563eb)" />} 
              {editingId ? 'Editar Cadastro' : 'Cadastrar Novo Cliente'}
            </h2>
            
<form onSubmit={handleSave}>
              <FormGroup>
                <label htmlFor="cliente-razao-social-nome">Razão Social / Nome Completo *</label>
                <input id="cliente-razao-social-nome" required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} placeholder="Ex: Clínica Sorriso LTDA" />
              </FormGroup>

              {/* O bloco de CNPJ responsivo */}
              <FormRow $columns="1fr 2fr">
                <FormGroup>
                  <label htmlFor="cliente-cnpj-da-empresa">CNPJ da Empresa *</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input id="cliente-cnpj-da-empresa" 
                      value={maskCPFOrCNPJ(form.document)} 
                      onChange={e => setForm({...form, document: e.target.value})} 
                      required 
                      placeholder="00.000.000/0000-00" 
                      maxLength={18} 
                      style={{ flex: 1 }}
                    />
                    <button 
                      type="button" 
                      onClick={handleSearchCNPJ}
                      disabled={isSearchingCnpj}
                      title="Preencher dados automaticamente"
                      style={{ 
                        background: 'var(--bg-ebf8ff, #ebf8ff)', color: 'var(--fg-3182ce, #2563eb)', border: '1px solid var(--bd-bee3f8, #bee3f8)', 
                        borderRadius: 8, padding: '0 16px', fontWeight: 700, 
                        cursor: isSearchingCnpj ? 'not-allowed' : 'pointer', 
                        display: 'flex', alignItems: 'center', transition: '0.2s' 
                      }}
                    >
                      {isSearchingCnpj ? '...' : <Search size={18} />}
                    </button>
                  </div>
                </FormGroup>
              </FormRow>

              <FormRow>
                <FormGroup>
                  <label htmlFor="cliente-regime-tributario">Regime Tributário</label>
                  <select id="cliente-regime-tributario" value={form.taxRegime} onChange={e => setForm({...form, taxRegime: e.target.value})}>
                    <option value="MEI">MEI</option>
                    <option value="Simples Nacional">Simples Nacional</option>
                    <option value="Lucro Presumido">Lucro Presumido</option>
                    <option value="Lucro Real">Lucro Real</option>
                  </select>
                </FormGroup>
              </FormRow>

              {/* Honorários e Status empilhados no mobile */}
              <FormRow>
                <FormGroup>
                  <label htmlFor="cliente-honorario-mensal">Honorário Mensal (R$)</label>
                  <input id="cliente-honorario-mensal" type="text" value={form.monthlyFee} onChange={e => setForm({...form, monthlyFee: maskCurrency(e.target.value)})} placeholder="Ex: 1.500,00" />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="cliente-status-do-cliente">Status do Cliente</label>
                  <select id="cliente-status-do-cliente" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="ATIVO">Ativo (Em Dia)</option>
                    <option value="INADIMPLENTE">Inadimplente</option>
                    <option value="SUSPENSO">Suspenso / Cancelado</option>
                  </select>
                </FormGroup>
              </FormRow>

              {/* Contatos empilhados no mobile */}
              <FormRow>
                <FormGroup>
                  <label htmlFor="cliente-e-mail-principal">E-mail Principal</label>
                  <input id="cliente-e-mail-principal" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value.trim().toLowerCase()})} placeholder="contato@empresa.com" />
                </FormGroup>
                <FormGroup>
                  <label htmlFor="cliente-telefone-whatsapp">Telefone / WhatsApp</label>
                  <input id="cliente-telefone-whatsapp" value={form.phone} onChange={e => setForm({...form, phone: maskPhone(e.target.value)})} placeholder="(11) 90000-0000" maxLength={15} />
                </FormGroup>
              </FormRow>

              <FormGroup style={{ marginTop: 8, background: 'var(--bg-f7fafc, #f7fafc)', padding: 16, borderRadius: 8, border: '1px dashed var(--bd-cbd5e0, #cbd5e0)' }}>
                {/* O conteúdo da data de certificado mantém-se igual! */}
                <label htmlFor="cliente-certificado" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--fg-dd6b20, #dd6b20)' }}>
                  <CalendarClock size={16} /> Vencimento do Certificado (e-CNPJ)
                </label>
                <input id="cliente-certificado" 
                  type="date" 
                  value={form.certificateExpiry} 
                  onChange={e => setForm({...form, certificateExpiry: e.target.value})} 
                  style={{ width: '100%', maxWidth: '100%' }} /* Alterado para esticar bem no mobile */
                />
                <span style={{ fontSize: 11, color: 'var(--fg-718096, #718096)', marginTop: 4 }}>
                  Preencha para o sistema criar alertas automáticos no Kanban 30 dias antes de vencer.
                </span>
              </FormGroup>

              <ModalActions>
                <button type="button" className="cancel" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Cancelar</button>
                <button type="submit" className="save" disabled={isSubmitting}>
                  {isSubmitting ? 'Salvando...' : 'Salvar Dossiê'}
                </button>
              </ModalActions>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}
    </Page>
  );
}
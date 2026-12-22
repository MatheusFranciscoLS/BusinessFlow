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
  Grid, Card, SummaryGrid, SummaryCard, Avatar
} from './styles';
import { Page, PageHeader, PrimaryButton, SecondaryButton, StatusChip, Waiting } from '../../components/ui';

import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { maskCPFOrCNPJ, maskPhone } from '../../utils/masks';
import CustomerModal from './CustomerModal';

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
  const [modalClient, setModalClient] = useState(null);
  const [openId, setOpenId] = useState(null); // no celular, o cartão aberto

  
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

  async function handleDelete(id) {
    if (!window.confirm('Tem certeza? Isso apagará o histórico deste cliente.')) return;
    const tId = toast.loading('Excluindo...');
    try {
      await api.delete(`/clients/${id}`);
      toast.success('Cliente excluído.', { id: tId });
      mutate();
    } catch (err) { toast.error('Erro ao excluir.', { id: tId }); }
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
        <PrimaryButton type="button" onClick={() => setModalClient({})}><Plus size={18} /> Novo Cliente</PrimaryButton>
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
                <SecondaryButton type="button" onClick={() => setModalClient(client)}><Edit size={16}/> Editar Cadastro</SecondaryButton>
                <SecondaryButton type="button" onClick={() => handleDelete(client.id)} style={{ color: 'var(--fg-b91c1c, #b91c1c)' }}><Trash2 size={16}/> Excluir</SecondaryButton>
              </div>
            </Card>
          ))}
        </Grid>
      )}

      {modalClient && (
        <CustomerModal client={modalClient} companyId={selectedCompany.id} onClose={() => setModalClient(null)} onSaved={mutate} />
      )}
    </Page>
  );
}
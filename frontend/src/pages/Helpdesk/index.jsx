import React, { useState, useMemo, useEffect, useRef } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

import { 
  LifeBuoy, Plus, MessageSquare, Clock, 
  AlertCircle, Send, User, Building2, X, ShieldAlert,CheckCheck
} from 'lucide-react';

import {
  Container, Layout, Sidebar, 
  TicketCard, Badge, ChatArea, MessageBubble, 
  ModalOverlay, ModalContent, FormGroup,
  FormRow, ChatHeader, ChatInputArea
} from './styles';
import { PageHeader, PrimaryButton, Waiting } from '../../components/ui';
import { useEsc } from '../../utils/useEsc';

const fetcher = (url) => api.get(url).then(res => res.data);

const STATUS_LABEL = { ABERTO: 'Aberto', EM_ANDAMENTO: 'Em análise', RESOLVIDO: 'Resolvido' };

export default function Helpdesk() {
  const { user, selectedCompany } = useAuth();
  const isClient = user?.role === 'CLIENT';
  const queryCompany = isClient ? user.companyAccessId : selectedCompany?.id;

  const queryParams = queryCompany 
    ? `?companyId=${queryCompany}&role=${user?.role}&userEmail=${user?.email}` 
    : null;

  const { data: clients } = useSWR(!isClient && queryCompany ? `/clients?companyId=${queryCompany}` : null, fetcher);
  const { error: ticketsError, data: tickets, mutate } = useSWR(queryParams ? `/tickets${queryParams}` : null, fetcher, { refreshInterval: 15000 });

  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const sortedTickets = useMemo(() => {
    if (!tickets) return [];
    return [...tickets].sort((a, b) => {
      const aUnread = isClient ? a.hasUnreadClient : a.hasUnreadAdmin;
      const bUnread = isClient ? b.hasUnreadClient : b.hasUnreadAdmin;
      if (aUnread && !bUnread) return -1;
      if (!aUnread && bUnread) return 1;
      return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt);
    });
  }, [tickets, isClient]);
  const [textMessage, setTextMessage] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useEsc(isModalOpen && !isSaving ? () => setIsModalOpen(false) : null);
  const messagesEndRef = useRef(null);

  const [form, setForm] = useState({ subject: '', department: 'Fiscal e Tributário', description: '', priority: 'NORMAL', clientId: '' });

  // Dossiê do cliente logado (Para a trava de segurança)
  const myClientRecord = useMemo(() => {
    if (!isClient || !clients) return null;
    return clients.find(c => c.email === user.email);
  }, [isClient, clients, user]);

  const selectedTicket = useMemo(() => {
    if (!tickets || !selectedTicketId) return null;
    return tickets.find(t => t.id === selectedTicketId);
  }, [tickets, selectedTicketId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedTicket?.messages]);

  useEffect(() => {
    if (selectedTicket) {
      const isUnread = isClient ? selectedTicket.hasUnreadClient : selectedTicket.hasUnreadAdmin;
      if (isUnread) {
        api.put(`/tickets/${selectedTicket.id}/read`, { role: user.role })
           .then(() => mutate());
      }
    }
  }, [selectedTicketId, selectedTicket, isClient, user.role, mutate]);

  async function handleCreateTicket(e) {
    e.preventDefault();
    if (!isClient && !form.clientId) return toast.error("Selecione um cliente.");

    if (isSaving) return;
    setIsSaving(true);
    const tId = toast.loading("Abrindo chamado...");
    try {
      const payload = {
        ...form,
        companyId: queryCompany,
        clientId: isClient ? (tickets?.[0]?.clientId || "") : form.clientId, 
        role: user.role
      };

      if (isClient && !payload.clientId) {
         if(myClientRecord) payload.clientId = myClientRecord.id;
      }

      await api.post('/tickets', payload);
      toast.success("Chamado aberto com sucesso!", { id: tId });
      setIsModalOpen(false);
      setForm({ subject: '', department: 'Fiscal e Tributário', description: '', priority: 'NORMAL', clientId: '' });
      mutate();
    } catch (err) { toast.error("Erro ao criar chamado.", { id: tId }); }
    finally { setIsSaving(false); }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!textMessage.trim() || !selectedTicketId) return;

    try {
      const msg = textMessage;
      setTextMessage('');
      await api.post(`/tickets/${selectedTicketId}/messages`, {
        message: msg,
        senderRole: user.role,
        senderName: user.name
      });
      mutate();
    } catch (err) { toast.error("Erro ao enviar mensagem."); }
  }

  async function handleUpdateStatus(newStatus) {
    try {
      await api.put(`/tickets/${selectedTicketId}/status`, { status: newStatus });
      toast.success("Status atualizado!");
      mutate();
    } catch (err) { toast.error("Erro ao atualizar status."); }
  }

  // PROTEÇÃO VISUAL: Bloqueia a tela se o dossiê ainda não existir no CRM do Escritório!
  if (isClient && clients && !myClientRecord && !tickets) {
    return (
      <Container style={{ textAlign: 'center', padding: 60 }}>
        <ShieldAlert size={48} color="var(--fg-e53e3e, #c53030)" style={{ marginBottom: 16 }} />
        <h2>Acesso Pendente</h2>
        <p>A sua conta está a ser configurada. Fale com o seu contador.</p>
      </Container>
    );
  }

  return (
    <Container>
      <PageHeader>
        <h1>Suporte e Atendimento</h1>
        <PrimaryButton type="button" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Nova Conversa
        </PrimaryButton>
      </PageHeader>

      {!tickets ? (
        <Waiting error={ticketsError}><p style={{ color: 'var(--fg-a0aec0, #66748a)', textAlign: 'center' }}>Carregando chamados...</p></Waiting>
      ) : (
        <Layout>
          {/* PAINEL ESQUERDO: Lista de Tickets */}
          <Sidebar $hasSelectedTicket={!!selectedTicket}>
            <div style={{ padding: '20px', borderBottom: '1px solid var(--bd-edf2f7, #edf2f7)', background: 'var(--bg-f8fafc, #f8fafc)' }}>
              <h2 style={{ margin: 0, fontSize: 16, color: 'var(--fg-2d3748, #2d3748)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquare size={18} /> Histórico de Conversas
              </h2>
            </div>
            <div tabIndex={0} role="region" aria-label="Lista de chamados" style={{ flex: 1, overflowY: 'auto' }}>
              {tickets.length === 0 ? (
                <p style={{ padding: 20, textAlign: 'center', color: 'var(--fg-a0aec0, #66748a)', fontSize: 14 }}>Nenhum chamado aberto.</p>
              ) : (
                sortedTickets.map(ticket => {
                  const isUnread = isClient ? ticket.hasUnreadClient : ticket.hasUnreadAdmin;
                  return (
                    <TicketCard 
                      key={ticket.id} 
                      $active={selectedTicketId === ticket.id}
                      onClick={() => setSelectedTicketId(ticket.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Badge $status={ticket.status}>{STATUS_LABEL[ticket.status] || ticket.status}</Badge>
                        <span style={{ fontSize: 12, color: 'var(--fg-a0aec0, #66748a)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> {new Date(ticket.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 4px 0', fontSize: 15, color: 'var(--fg-2d3748, #2d3748)', fontWeight: isUnread ? 800 : 600 }}>
                        {ticket.subject}
                      </h3>
                      {!isClient && ticket.client && (
                        <div style={{ fontSize: 12, color: 'var(--fg-718096, #5a6678)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
                          <Building2 size={12} /> {ticket.client.fullName}
                        </div>
                      )}
                      {isUnread && (
                        <div style={{ width: 8, height: 8, background: '#c53030', borderRadius: '50%', marginTop: 8 }} />
                      )}
                    </TicketCard>
                  );
                })
              )}
            </div>
          </Sidebar>

          {/* PAINEL DIREITO: Área de Chat */}
          <ChatArea $hasSelectedTicket={!!selectedTicket}>
            {!selectedTicket ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--fg-a0aec0, #66748a)' }}>
                <MessageSquare size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
                <p>Selecione um chamado para ver as mensagens</p>
              </div>
            ) : (
              <>
                {/* CABEÇALHO DO CHAT */}
                <ChatHeader>
                  <div className="chat-info">
                    <h2 style={{ margin: 0, fontSize: 18, color: 'var(--fg-2d3748, #2d3748)' }}>{selectedTicket.subject}</h2>
                    <div className="chat-meta">
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle size={14} /> Prioridade: {selectedTicket.priority}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><User size={14} /> Departamento: {selectedTicket.department}</span>
                    </div>
                  </div>
                  <button onClick={() => setSelectedTicketId(null)} style={{ background: 'var(--bg-ffffff, white)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: 'var(--fg-a0aec0, #66748a)' }}>
                    <X size={20} />
                  </button>
                </ChatHeader>

                {/* Área de rolagem do chat */}
                <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <MessageBubble $isMine={isClient}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4, color: isClient ? 'var(--fg-025c4c, #025c4c)' : 'var(--fg-1f2937, #1f2937)' }}>
                      {isClient ? 'Você' : selectedTicket.client?.fullName}
                    </div>
                    {selectedTicket.description}
                    <span className="meta">
                      {new Date(selectedTicket.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      {isClient && <CheckCheck size={14} color="#53bdeb" />}
                    </span>
                  </MessageBubble>

                  {selectedTicket.messages.map(msg => {
                    const isMine = msg.senderRole === user.role;
                    return (
                      <MessageBubble key={msg.id} $isMine={isMine}>
                        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4, color: isMine ? 'var(--fg-025c4c, #025c4c)' : 'var(--fg-1f2937, #1f2937)' }}>
                          {isMine ? 'Você' : msg.senderName}
                        </div>
                        {msg.message}
                        <span className="meta">
                          {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          {isMine && <CheckCheck size={14} color="#53bdeb" />}
                        </span>
                      </MessageBubble>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* TECLADO DO CHAT REFEITO (Empilha o status no mobile) */}
                <ChatInputArea>
                  {!isClient && (
                    <select 
                      value={selectedTicket.status} 
                      onChange={e => handleUpdateStatus(e.target.value)} 
                      style={{ padding: '12px', borderRadius: 12, border: 'none', fontSize: 13, background: 'var(--bg-ffffff, white)', fontWeight: 700, outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', cursor: 'pointer' }}
                    >
                      <option value="ABERTO">Aberto</option>
                      <option value="EM_ANDAMENTO">Em Análise</option>
                      <option value="RESOLVIDO">Resolvido</option>
                    </select>
                  )}

                  <form className="chat-form" onSubmit={handleSendMessage}>
                    <input 
                      value={textMessage}
                      onChange={e => setTextMessage(e.target.value)}
                      placeholder="Digite uma mensagem..."
                      style={{ flex: 1, padding: '14px 20px', borderRadius: 12, border: 'none', outline: 'none', fontSize: 15, background: 'var(--bg-ffffff, white)', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                    />
                    <button type="submit" disabled={!textMessage.trim() || selectedTicket.status === 'RESOLVIDO'} style={{ background: textMessage.trim() && selectedTicket.status !== 'RESOLVIDO' ? '#00a884' : 'var(--bg-a0aec0, #66748a)', color: 'white', border: 'none', width: 48, height: 48, borderRadius: '50%', cursor: selectedTicket.status === 'RESOLVIDO' ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s', flexShrink: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                      <Send size={20} style={{ marginLeft: textMessage.trim() ? 4 : 0 }} />
                    </button>
                  </form>
                </ChatInputArea>
              </>
            )}
          </ChatArea>
        </Layout>
      )}

      {/* MODAL Nova Conversa
 */}
      {isModalOpen && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Nova conversa">
          <ModalContent>
            <h2 style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--fg-2d3748, #2d3748)' }}>
              <LifeBuoy color="var(--fg-3182ce, #2563eb)" /> Iniciar Atendimento

            </h2>
            <form onSubmit={handleCreateTicket}>
              
              {!isClient && (
                <FormGroup>
                  <label htmlFor="chamado-cliente-solicitante">Cliente Solicitante *</label>
                  <select id="chamado-cliente-solicitante" value={form.clientId} onChange={e => setForm({...form, clientId: e.target.value})} required>
                    <option value="">Selecione o cliente...</option>
                    {clients?.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                  </select>
                </FormGroup>
              )}

              <FormGroup>
                <label htmlFor="chamado-assunto-do-chamado">Assunto do Chamado *</label>
                <input id="chamado-assunto-do-chamado" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required placeholder="Ex: Dúvida sobre emissão de NF" />
              </FormGroup>

<FormRow>
                <FormGroup>
                  <label htmlFor="chamado-departamento">Departamento</label>
                  <select id="chamado-departamento" value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
                    <option value="Fiscal e Tributário">Fiscal e Tributário</option>
                    <option value="Contábil">Contábil</option>
                    <option value="DP e RH">Departamento Pessoal (RH)</option>
                    <option value="Legal e Societário">Legal e Societário</option>
                    <option value="Outros">Outros</option>
                  </select>
                </FormGroup>
                <FormGroup>
                  <label htmlFor="chamado-prioridade">Prioridade</label>
                  <select id="chamado-prioridade" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="NORMAL">Normal</option>
                    <option value="ALTA">Alta (Urgente)</option>
                  </select>
                </FormGroup>
              </FormRow>

              <FormGroup>
                <label htmlFor="chamado-descricao-do-pedido">Descrição do Pedido *</label>
                <textarea id="chamado-descricao-do-pedido" rows="4" required value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Descreva com detalhes o que precisa..." style={{ fontFamily: 'inherit' }} />
              </FormGroup>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 32 }}>
                <button type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving} style={{ background: 'var(--bg-edf2f7, #edf2f7)', color: 'var(--fg-4a5568, #4a5568)', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={isSaving} style={{ background: '#2563eb', color: 'white', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Abrir Chamado</button>
              </div>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}
    </Container>
  );
}
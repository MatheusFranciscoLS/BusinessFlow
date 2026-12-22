import { isPastDay } from '../../utils/isPastDay';
import React, { useState, useMemo } from 'react';
import useSWR from 'swr';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Calendar, Plus, Clock, AlertTriangle, Zap, Building2, 
  CheckCircle, ListTodo, DollarSign, ArrowDownCircle, ArrowUpCircle, Receipt, Repeat,
  Trash2, ArrowRight, MoreHorizontal
} from 'lucide-react';

import {
  Container, ActionGroup, CardsGrid, StatCard,
  TabsContainer, TabButton, KanbanBoard, Column, ColumnHeader, Card,
  RadarGrid, RadarCard, ModalOverlay, ModalContent, FormGroup,
  FormRow
} from './styles';
import { PageHeader, PrimaryButton, SecondaryButton, Waiting } from '../../components/ui';
import { useEsc } from '../../utils/useEsc';

const fetcher = (url) => api.get(url).then(res => res.data);

const COLUMNS = [
  { id: 'A_FAZER', title: 'A Fazer', color: 'var(--fg-4a5568, #4a5568)', bg: 'var(--bg-edf2f7, #edf2f7)', icon: <ListTodo size={18} /> },
  { id: 'EM_ANDAMENTO', title: 'Em Processamento', color: 'var(--fg-d69e2e, #d69e2e)', bg: 'var(--bg-fffff0, #fffff0)', icon: <Clock size={18} /> },
  { id: 'CONCLUIDO', title: 'Concluído / Entregue', color: 'var(--fg-38a169, #38a169)', bg: 'var(--bg-f0fff4, #f0fff4)', icon: <CheckCircle size={18} /> }
];

// Descrição longa aparece em 3 linhas; o botão abre o resto.
function Descricao({ text, background }) {
  const [aberta, setAberta] = useState(false);
  const longa = text.length > 110;
  const corte = aberta || !longa ? {} : { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
  return (
    <div className="descricao" data-closed={longa && !aberta} style={{ margin: '0 0 12px 0', padding: 8, borderRadius: 6, background }}>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--fg-4a5568, #4a5568)', overflowWrap: 'anywhere', ...corte }}>{text}</p>
      {longa && (
        <button type="button" aria-expanded={aberta} onClick={() => setAberta(!aberta)} style={{ background: 'none', border: 'none', padding: '6px 0 0', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--fg-3182ce, #2563eb)' }}>
          {aberta ? 'Ver menos' : 'Ver mais'}
        </button>
      )}
    </div>
  );
}

export default function Agenda() {
  const { user, selectedCompany } = useAuth();
  const isClient = user?.role === 'CLIENT';
  const [showOptions, setShowOptions] = useState(false);
  const queryCompany = isClient ? user.companyAccessId : selectedCompany?.id;
  
  const { data: clients } = useSWR(!isClient && queryCompany ? `/clients?companyId=${queryCompany}` : null, fetcher);
  
  // O backend extrai a identidade do token!
  const queryParams = queryCompany ? `?companyId=${queryCompany}` : null;

  const { error: tasksError, data: tasks, mutate: mutateTasks } = useSWR(queryParams ? `/tasks${queryParams}` : null, fetcher);
  const { error: transError, data: allTransactions, mutate: mutateTrans } = useSWR(queryParams ? `/transactions${queryParams}` : null, fetcher);
  
  const visibleTasks = useMemo(() => tasks || [], [tasks]);
  
  const pendingTransactions = useMemo(() => {
    return (allTransactions || [])
      .filter(t => t.status !== 'PAGO')
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [allTransactions]);

  const [activeTab, setActiveTab] = useState('KANBAN');
  const [isModalOpen, setIsModalOpen] = useState(false);
  useEsc(isModalOpen ? () => setIsModalOpen(false) : null);
  const [form, setForm] = useState({ title: '', description: '', priority: 'NORMAL', dueDate: '', clientId: '' });
  const [isScanning, setIsScanning] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [installments, setInstallments] = useState(1);

  const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

  // --- KANBAN LOGIC ---
  const handleDragStart = (e, taskId) => { if (isClient) return; e.dataTransfer.setData('taskId', taskId); };
  const handleDragOver = (e) => { if (isClient) return; e.preventDefault(); };
  
  const handleDrop = async (e, newStatus) => {
    if (isClient) return;
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;

    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t);
    mutateTasks(updatedTasks, false);

    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      mutateTasks(); 
    } catch (err) {
      toast.error("Erro ao mover a tarefa.");
      mutateTasks(); 
    }
  };

  const todayStr = new Date().toLocaleDateString('en-CA');

  async function handleCreateTask(e) {
    e.preventDefault();
    const tId = toast.loading("Criando prazo...");
    try {
      // AQUI ENVIAMOS A ORDEM DE REPETIÇÃO PARA O SERVIDOR!
      await api.post('/tasks', { ...form, companyId: queryCompany, installments: isRecurring ? installments : 1 });
      toast.success("Obrigação criada!", { id: tId });
      setIsModalOpen(false);
      setForm({ title: '', description: '', priority: 'NORMAL', dueDate: '', clientId: '' });
      mutateTasks();
    } catch (err) { toast.error("Erro ao criar obrigação.", { id: tId }); }
  }

  async function handleDeleteTask(taskId) {
    if(!window.confirm("Apagar esta obrigação do quadro?")) return;
    const tId = toast.loading("Excluindo...");
    try {
      await api.delete(`/tasks/${taskId}`);
      mutateTasks();
      toast.success("Obrigação excluída!", { id: tId });
    } catch (err) { toast.error("Erro ao excluir.", { id: tId }); }
  }

  // Cria as tarefas das obrigações que vencem no mês, conforme o regime de cada cliente.
  // Os prazos vêm de fontes oficiais (descrição de cada tarefa traz a fonte).
  async function handleGenerateObligations() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    if (!window.confirm(`Gerar as obrigações que vencem em ${String(month).padStart(2, '0')}/${year} para os clientes ativos? Quem já tem a tarefa não é duplicado.`)) return;

    const tId = toast.loading("Gerando obrigações...");
    try {
      const { data } = await api.post('/obligations/generate', { month, year });
      const semRegime = data.clientsWithoutRegime.length;
      toast.success(
        `${data.created} tarefas criadas, ${data.skipped} já existiam.` + (semRegime ? ` ${semRegime} cliente(s) sem regime tributário conhecido ficaram de fora.` : ''),
        { id: tId, duration: 6000 },
      );
      mutateTasks();
    } catch (err) {
      toast.error(err.response?.data?.error || "Falha ao gerar obrigações.", { id: tId });
    }
  }

  async function handleAutoScan() {
    setIsScanning(true);
    const tId = toast.loading("Verificando Certificados Digitais...");
    try {
      const res = await api.post('/tasks/auto-scan', { companyId: queryCompany });
      if (res.data.newTasksGenerated > 0) {
        toast.success(`Automação concluída! ${res.data.newTasksGenerated} alertas gerados.`, { id: tId, duration: 4000 });
      } else {
        toast.success("Tudo em dia! Nenhum certificado a vencer.", { id: tId, duration: 4000 });
      }
      mutateTasks();
    } catch (err) { toast.error("Falha ao executar o robô.", { id: tId }); } 
    finally { setIsScanning(false); }
  }

  // --- BPO LOGIC ---
  async function handlePayBoleto(t) {
    if (!window.confirm(`Dar baixa em: ${t.title || t.description}? O valor constará como PAGO no módulo Financeiro.`)) return;
    const toastId = toast.loading('Processando conciliação...');
    try {
        const formData = new FormData();
        formData.append('title', t.title || t.description); 
        formData.append('description', t.description || t.title);
        formData.append('amount', t.amount || t.price); 
        formData.append('category', t.category);
        formData.append('type', t.type); 
        formData.append('date', new Date(t.date).toISOString());
        formData.append('status', 'PAGO'); 
        if(t.paymentMethod) formData.append('paymentMethod', t.paymentMethod); 
        if(t.clientId) formData.append('clientId', t.clientId);

        await api.put(`/transactions/${t.id}`, formData);
        mutateTrans(); 
        toast.success("Baixa realizada com sucesso!", { id: toastId });
    } catch { toast.error("Erro ao dar baixa.", { id: toastId }); }
  }

  const getPriorityColor = (prio) => {
    switch(prio) { case 'URGENTE': return '#e53e3e'; case 'ALTA': return '#ed8936'; case 'NORMAL': return '#2563eb'; case 'BAIXA': return '#718096'; default: return '#a0aec0'; }
  };

  const sortedTasks = useMemo(() => {
    return [...visibleTasks].sort((a, b) => {
      const aOverdue = isPastDay(a.dueDate) && a.status !== 'CONCLUIDO';
      const bOverdue = isPastDay(b.dueDate) && b.status !== 'CONCLUIDO';
      
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      
      const pWeight = { 'URGENTE': 4, 'ALTA': 3, 'NORMAL': 2, 'BAIXA': 1 };
      if (pWeight[a.priority] !== pWeight[b.priority]) return pWeight[b.priority] - pWeight[a.priority];
      
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }, [visibleTasks]);
  
  const pendingTasksCount = visibleTasks.filter(t => t.status !== 'CONCLUIDO').length;
  const overdueTasksCount = visibleTasks.filter(t => isPastDay(t.dueDate) && t.status !== 'CONCLUIDO').length;
  const toPayCount = pendingTransactions.filter(t => t.type === 'saida' || t.type === 'outcome').length;
  const toReceiveCount = pendingTransactions.filter(t => t.type === 'entrada' || t.type === 'income').length;

  return (
    <Container>
      <PageHeader>
        <h1>Gestão de Tarefas e Prazos</h1>
        {!isClient && (
          <ActionGroup data-open={showOptions}>
            {activeTab === 'KANBAN' && (
              <SecondaryButton type="button" className="extra" onClick={handleGenerateObligations}>
                <Repeat size={18} /> Gerar obrigações do mês
              </SecondaryButton>
            )}
            {activeTab === 'KANBAN' && (
              <SecondaryButton type="button" className="extra" onClick={handleAutoScan} disabled={isScanning}>
                <Zap size={18} /> {isScanning ? 'Verificando...' : 'Varredura de Prazos'}
              </SecondaryButton>
            )}
            <PrimaryButton type="button" className="main" onClick={() => setIsModalOpen(true)}>
              <Plus size={18} /> Nova Tarefa
            </PrimaryButton>
            {activeTab === 'KANBAN' && (
              <SecondaryButton type="button" className="toggle" aria-expanded={showOptions} onClick={() => setShowOptions(!showOptions)}>
                <MoreHorizontal size={18} /> {showOptions ? 'Menos opções' : 'Mais opções'}
              </SecondaryButton>
            )}
          </ActionGroup>
        )}
      </PageHeader>

      <CardsGrid>
        <StatCard>
          <div className="title">Tarefas Pendentes <ListTodo size={18} color="var(--fg-3182ce, #2563eb)" /></div>
          <div className="value" style={{ color: 'var(--fg-3182ce, #2563eb)' }}>{pendingTasksCount}</div>
        </StatCard>
        <StatCard>
          <div className="title">Tarefas Atrasadas <AlertTriangle size={18} color="var(--fg-e53e3e, #e53e3e)" /></div>
          <div className="value" style={{ color: 'var(--fg-e53e3e, #e53e3e)' }}>{overdueTasksCount}</div>
        </StatCard>
        <StatCard>
          <div className="title">Contas a Receber (BPO) <ArrowUpCircle size={18} color="var(--fg-38a169, #38a169)" /></div>
          <div className="value" style={{ color: 'var(--fg-38a169, #38a169)' }}>{toReceiveCount}</div>
        </StatCard>
        <StatCard>
          <div className="title">Contas a Pagar (BPO) <ArrowDownCircle size={18} color="var(--fg-e53e3e, #e53e3e)" /></div>
          <div className="value" style={{ color: 'var(--fg-e53e3e, #e53e3e)' }}>{toPayCount}</div>
        </StatCard>
      </CardsGrid>

      <TabsContainer>
        <TabButton $active={activeTab === 'KANBAN'} onClick={() => setActiveTab('KANBAN')}>
          <ListTodo size={20} /> Quadro Operacional (Fiscal & RH)
          {/* NOVO: Badge inteligente que avisa quantas tarefas não estão concluídas */}
          {pendingTasksCount > 0 && (
            <span style={{ background: '#e53e3e', color: 'white', fontSize: 11, padding: '2px 8px', borderRadius: 12, marginLeft: 8 }}>
              {pendingTasksCount}
            </span>
          )}
        </TabButton>
        <TabButton $active={activeTab === 'BPO'} onClick={() => setActiveTab('BPO')}>
          <DollarSign size={20} /> Radar de Contas (BPO Financeiro)
          {/* O badge do financeiro que já funcionava perfeitamente */}
          {pendingTransactions.length > 0 && (
            <span style={{ background: '#e53e3e', color: 'white', fontSize: 11, padding: '2px 8px', borderRadius: 12, marginLeft: 8 }}>
              {pendingTransactions.length}
            </span>
          )}
        </TabButton>
      </TabsContainer>

      {activeTab === 'KANBAN' && (
        <div style={{ marginBottom: 40 }}>
          {!tasks ? (
            <Waiting error={tasksError}><p style={{ color: 'var(--fg-a0aec0, #a0aec0)' }}>Carregando quadro fiscal...</p></Waiting>
          ) : (
            <KanbanBoard>
              {COLUMNS.map(col => (
                <Column key={col.id} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, col.id)}>
                  <ColumnHeader $color={col.color} $bg={col.bg}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{col.icon} {col.title}</span>
                    <span style={{ background: 'var(--bg-ffffff, white)', padding: '2px 8px', borderRadius: 12, fontSize: 12 }}>
                      {visibleTasks.filter(t => t.status === col.id).length}
                    </span>
                  </ColumnHeader>
                  
                  <div style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
                    {/* Troca visibleTasks por sortedTasks */}
                    {sortedTasks.filter(t => t.status === col.id).map(task => {
                      const isOverdue = isPastDay(task.dueDate) && task.status !== 'CONCLUIDO';
                      
                      return (
                        <Card 
                          key={task.id} 
                          $priorityColor={getPriorityColor(task.priority)} 
                          $isClient={isClient} 
                          draggable={!isClient} 
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          style={{ background: isOverdue ? 'var(--bg-fff5f5, #fff5f5)' : 'var(--bg-ffffff, white)', opacity: task.status === 'CONCLUIDO' ? 0.7 : 1 }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                            <h4 style={{ margin: 0, color: isOverdue ? 'var(--fg-9b2c2c, #9b2c2c)' : 'var(--fg-2d3748, #2d3748)', fontSize: 15, fontWeight: 700 }}>{task.title}</h4>
                            
                            {/* O BOTÃO DE EXCLUIR PARA A EQUIPA */}
                            {!isClient && (
                              <button onClick={() => handleDeleteTask(task.id)} style={{ background: 'none', border: 'none', color: '#cbd5e0', cursor: 'pointer', padding: 0, transition: '0.2s' }} title="Excluir Obrigação" onMouseOver={e => e.currentTarget.style.color = 'var(--fg-e53e3e, #e53e3e)'} onMouseOut={e => e.currentTarget.style.color = '#cbd5e0'}>
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>

                          {!isClient && task.client && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--fg-718096, #718096)', marginBottom: 8, fontWeight: 600 }}>
                              <Building2 size={12} /> {task.client.fullName}
                            </div>
                          )}
                          
                          {task.description && (
                            <Descricao text={task.description} background={isOverdue ? 'var(--bg-ffffff, white)' : 'var(--bg-f7fafc, #f7fafc)'} />
                          )}
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, fontWeight: 700 }}>
                            <span style={{ color: getPriorityColor(task.priority), background: `${getPriorityColor(task.priority)}15`, padding: '4px 8px', borderRadius: 6 }}>
                              {task.priority}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: isOverdue ? 'var(--fg-e53e3e, #e53e3e)' : 'var(--fg-718096, #718096)' }}>
                              {isOverdue ? <AlertTriangle size={14} /> : <Clock size={14} />} 
                              {new Date(task.dueDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                            </span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </Column>
              ))}
            </KanbanBoard>
          )}
        </div>
      )}

      {activeTab === 'BPO' && (
        <div>
          {!allTransactions ? (
             <Waiting error={transError}><p style={{ color: 'var(--fg-a0aec0, #a0aec0)' }}>Carregando radar financeiro...</p></Waiting>
          ) : pendingTransactions.length === 0 ? (
            <div style={{ background: 'var(--bg-f0fff4, #f0fff4)', border: '1px solid var(--bd-c6f6d5, #c6f6d5)', padding: 24, borderRadius: 12, color: 'var(--fg-22543d, #22543d)', display: 'flex', alignItems: 'center', gap: 12 }}>
              <CheckCircle size={24} /> <strong>Excelente!</strong> Não existem pendências financeiras para o período.
            </div>
          ) : (
            <RadarGrid>
              {pendingTransactions.map(t => {
                const isIncome = t.type === 'entrada' || t.type === 'income';
                const isOverdue = isPastDay(t.date);

                return (
                  <RadarCard key={t.id} $isIncome={isIncome}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {isIncome ? <ArrowUpCircle size={20} color="var(--fg-48bb78, #48bb78)" /> : <ArrowDownCircle size={20} color="var(--fg-e53e3e, #e53e3e)" />}
                        <strong style={{ color: 'var(--fg-2d3748, #2d3748)', fontSize: 15 }}>{t.title || t.description}</strong>
                      </div>
                      <span style={{ fontSize: 18, fontWeight: 700, color: isIncome ? 'var(--fg-38a169, #38a169)' : 'var(--fg-e53e3e, #e53e3e)' }}>
                         {formatCurrency(t.amount || t.price)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--fg-718096, #718096)' }}>
                      {!isClient && t.client && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Building2 size={14}/> {t.client.fullName}</span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Receipt size={14}/> {t.category || 'Geral'}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: isOverdue ? 'var(--fg-e53e3e, #e53e3e)' : 'var(--fg-718096, #718096)', fontWeight: isOverdue ? 700 : 400 }}>
                        <Clock size={14}/> Vencimento: {new Date(t.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} {isOverdue && "(Atrasado)"}
                      </span>
                    </div>

                    {/* AÇÃO DO GESTOR: Dar Baixa */}
                    {!isClient && (
                      <div style={{ borderTop: '1px solid var(--bd-edf2f7, #edf2f7)', paddingTop: 12, marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => handlePayBoleto(t)} 
                          style={{ background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', color: 'var(--fg-4a5568, #4a5568)', padding: '8px 16px', borderRadius: 6, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: '0.2s' }}
                          onMouseOver={e => { e.currentTarget.style.background = '#38a169'; e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = '#38a169'; }}
                          onMouseOut={e => { e.currentTarget.style.background = 'var(--bg-f7fafc, #f7fafc)'; e.currentTarget.style.color = 'var(--fg-4a5568, #4a5568)'; e.currentTarget.style.borderColor = 'var(--bd-e2e8f0, #e2e8f0)'; }}
                        >
                          <CheckCircle size={16} /> Dar Baixa (Marcar como Pago)
                        </button>
                      </div>
                    )}

                    {/* AÇÃO DO CLIENTE: Pagar Conta */}
                    {isClient && !isIncome && (
                      <div style={{ borderTop: '1px solid var(--bd-edf2f7, #edf2f7)', paddingTop: 12, marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
                         <button onClick={() => window.location.hash = '#/app/financeiro'} style={{ background: '#38a169', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: '0.2s', boxShadow: '0 2px 6px rgba(56,161,105,0.3)' }}>
                            Pagar no Financeiro <ArrowRight size={16} />
                         </button>
                      </div>
                    )}
                  </RadarCard>
                )
              })}
            </RadarGrid>
          )}
        </div>
      )}

      {/* MODAL KANBAN */}
      {isModalOpen && !isClient && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Obrigação">
          <ModalContent>
            <h2 style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--fg-2d3748, #2d3748)' }}>
              <Calendar color="var(--fg-3182ce, #2563eb)" /> Agendar Obrigação Fiscal
            </h2>
            <form onSubmit={handleCreateTask}>
              <FormGroup>
                <label htmlFor="agenda-titulo-da-obrigacao">Título da Obrigação</label>
                <input id="agenda-titulo-da-obrigacao" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required placeholder="Ex: Enviar DAS Simples Nacional" />
              </FormGroup>

              <FormGroup>
                <label htmlFor="agenda-vincular-a-cliente">Vincular a Cliente (Opcional)</label>
                <select id="agenda-vincular-a-cliente" value={form.clientId} onChange={e => setForm({...form, clientId: e.target.value})}>
                  <option value="">Obrigação Interna da Agência...</option>
                  {clients?.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                </select>
              </FormGroup>
              
              <FormRow>
                <FormGroup>
                  <label htmlFor="agenda-data-de-vencimento">Data de Vencimento</label>
                  <input id="agenda-data-de-vencimento" 
                    type="date" 
                    min={todayStr} 
                    value={form.dueDate} 
                    onChange={e => setForm({...form, dueDate: e.target.value})} 
                    required 
                  />
                </FormGroup>
                
                <FormGroup>
                  <label htmlFor="agenda-prioridade">Prioridade</label>
                  <select id="agenda-prioridade" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="BAIXA">Baixa</option>
                    <option value="NORMAL">Normal</option>
                    <option value="ALTA">Alta</option>
                    <option value="URGENTE">Urgente</option>
                  </select>
                </FormGroup>
              </FormRow>

              <div style={{ background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-edf2f7, #edf2f7)', padding: '16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600, color: 'var(--fg-2d3748, #2d3748)' }}>
                  <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                  <Repeat size={18} color="var(--fg-3182ce, #2563eb)" /> Tornar esta obrigação recorrente (Mensal)
                </label>
                {isRecurring && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '26px' }}>
                    <span style={{ fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)' }}>Gerar prazos para os próximos</span>
                    <input type="number" min="2" max="60" value={installments} onChange={(e) => setInstallments(e.target.value)} style={{ width: '80px', padding: '8px', borderRadius: '6px', border: '1px solid var(--bd-cbd5e0, #cbd5e0)' }} />
                    <span style={{ fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)' }}>meses</span>
                  </div>
                )}
              </div>

              <FormGroup>
                <label htmlFor="agenda-instrucoes-notas">Instruções / Notas</label>
                <textarea id="agenda-instrucoes-notas" rows="3" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Observações para a equipe (opcional)..." style={{ fontFamily: 'inherit' }} />
              </FormGroup>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'var(--bg-edf2f7, #edf2f7)', color: 'var(--fg-4a5568, #4a5568)', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" style={{ background: '#2563eb', color: 'white', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Salvar no Quadro</button>
              </div>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}
    </Container>
  );
}
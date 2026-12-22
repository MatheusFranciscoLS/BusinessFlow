import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import styled, { keyframes } from 'styled-components';
import {
  Plus, Search, FileText, ChevronLeft, ChevronRight, CheckCircle, Repeat,
  Link as LinkIcon, ShieldAlert, Download, SlidersHorizontal, MoreHorizontal
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
    Container, SummaryContainer, TableContainer,
    SearchContainer, MonthNavigator, HeaderActions, Filters
} from './styles';
import { Page, PageHeader, PrimaryButton, SecondaryButton, FilterGroup, FilterButton } from '../../components/ui';
import { MONTHS_BR, isIncomeType } from './format';
import { exportCSV, exportPDF } from './exportReports';
import Summary from './Summary';
import TransactionTable from './TransactionTable';
import TransactionModal from './TransactionModal';
import OfxModal from './OfxModal';
import PixModal from './PixModal';

const shimmer = keyframes`0% { background-position: -1000px 0; } 100% { background-position: 1000px 0; }`;
const SkeletonRow = styled.div`height: 60px; width: 100%; border-radius: 8px; margin-bottom: 12px; background: var(--bg-f0f0f0, #f0f0f0); background-image: linear-gradient(90deg, var(--bg-f0f0f0, #f0f0f0) 0px, var(--bg-fafafa, #fafafa) 150px, var(--bg-f0f0f0, #f0f0f0) 300px); background-size: 1000px 100%; animation: ${shimmer} 2s infinite linear;`;

const filterStyle = { padding: '0 40px 0 16px', borderRadius: '8px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', outline: 'none', background: 'var(--bg-ffffff, white) url("data:image/svg+xml;utf8,<svg fill=\'%23a0aec0\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 12px center', WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', fontWeight: 600, color: 'var(--fg-4a5568, #4a5568)', height: 48, cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' };
const fetcher = (url) => api.get(url).then(res => res.data);

export default function Financial() {
    const { user, selectedCompany } = useAuth(); 
    const isClient = user?.role === 'CLIENT';
    const queryCompany = isClient ? user?.companyAccessId : selectedCompany?.id;

    // --- ESTADOS GERAIS ---
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false); 

    // --- FILTROS ---
    const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
    const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

    const [showAllTime, setShowAllTime] = useState(false); 
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('Todos');
    const [statusFilter, setStatusFilter] = useState('Todos');
    const [showFilters, setShowFilters] = useState(false);
    const [showOptions, setShowOptions] = useState(false);
    const [clientFilter, setClientFilter] = useState(''); 

    // Vindo da busca: mostra o histórico todo, para o lançamento não ficar escondido em outro mês.
    const [params] = useSearchParams();
    useEffect(() => {
        if (!params.has('busca')) return;
        setSearchTerm(params.get('busca'));
        setShowAllTime(true);
        setClientFilter(params.get('caixa') === 'interno' ? 'INTERNO' : '');
    }, [params]);

    // --- ESTADOS DE AÇÕES EM MASSA E PIX ---
    const [selectedIds, setSelectedIds] = useState([]); 
    const [pixTransaction, setPixTransaction] = useState(null);
    const [isOfxModalOpen, setIsOfxModalOpen] = useState(false);

    const timeQuery = showAllTime ? '' : `&month=${currentMonth}&year=${currentYear}`;
    const queryParams = queryCompany ? `?companyId=${queryCompany}${timeQuery}` : null;
    
    const { data: transactions, error, mutate } = useSWR(queryParams ? `/transactions${queryParams}` : null, fetcher);
    const { data: clients } = useSWR(!isClient && queryCompany ? `/clients?companyId=${queryCompany}` : null, fetcher);

    const myClientRecord = useMemo(() => {
        if (!isClient || !clients) return null;
        return clients.find(c => c.email === user.email);
    }, [isClient, clients, user]);

    const categories = useMemo(() => {
        if (!transactions) return ['Todos'];
        const uniqueCats = [...new Set(transactions.map(t => t.category).filter(Boolean))];
        return ['Todos', ...uniqueCats];
    }, [transactions]);

    function handlePreviousMonth() { 
        if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(y => y - 1); } 
        else { setCurrentMonth(m => m - 1); } 
    }
    
    function handleNextMonth() { 
        if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(y => y + 1); } 
        else { setCurrentMonth(m => m + 1); } 
    }

    // A baixa em lote não pode levar itens marcados em outro mês ou filtro.
    useEffect(() => { setSelectedIds([]); }, [transactions, searchTerm, filterCategory, clientFilter, statusFilter]);

    const filteredTransactions = useMemo(() => {
        if (!transactions) return [];
        let filtered = transactions;

        if (!isClient) {
            if (clientFilter === "CLIENTES") {
                filtered = filtered.filter(t => t.clientId !== null); 
            } else if (clientFilter === "INTERNO") {
                filtered = filtered.filter(t => t.clientId === null); 
            } else if (clientFilter) {
                filtered = filtered.filter(t => t.clientId === clientFilter);
            }
        }

return filtered.filter(t => {
            const titleMatch = t.title ? t.title.toLowerCase().includes(searchTerm.toLowerCase()) : false;
            const clientMatch = t.client?.fullName ? t.client.fullName.toLowerCase().includes(searchTerm.toLowerCase()) : false;
            const matchesSearch = searchTerm === '' || titleMatch || clientMatch;
            const matchesCategory = filterCategory === 'Todos' || t.category === filterCategory;
            
            // A LÓGICA DO NOVO FILTRO DE STATUS
            const matchesStatus = statusFilter === 'Todos' || 
                                 (statusFilter === 'Pendentes' && t.status !== 'PAGO') || 
                                 (statusFilter === 'Pagos' && t.status === 'PAGO');
                                 
            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [transactions, searchTerm, filterCategory, clientFilter, isClient, statusFilter]);

const filteredSummary = useMemo(() => {
        return filteredTransactions.reduce((acc, transaction) => {
            const amount = transaction.amount || transaction.price || 0;
            const isFirmIncome = isIncomeType(transaction.type);
            const displayAsIncome = isClient ? !isFirmIncome : isFirmIncome; 

            // 1. CÁLCULO PARA O GESTOR (ESCRITÓRIO) - Apenas o Realizado (PAGO)
            if (transaction.status === 'PAGO') {
                if (displayAsIncome) { 
                    acc.entradas += amount; acc.total += amount; 
                } else { 
                    acc.saidas += amount; acc.total -= amount; 
                }
            }

            // 2. CÁLCULO PARA A DONA ANA (CLIENTE) - Somamos o que ela TEM A PAGAR (!displayAsIncome = Despesa para ela)
            if (isClient && !displayAsIncome) {
                if (transaction.status === 'PAGO') {
                    acc.clientPago += amount;
                } else if (transaction.status === 'ATRASADO') {
                    acc.clientAtrasado += amount;
                } else {
                    // PENDENTE, AGENDADO, EM ANÁLISE...
                    acc.clientPendente += amount;
                }
            }

            return acc;
        }, { entradas: 0, saidas: 0, total: 0, clientPendente: 0, clientAtrasado: 0, clientPago: 0 });
    }, [filteredTransactions, isClient]);

    // --- FUNÇÕES EM MASSA (BULK ACTIONS) ---
    function toggleSelect(id) {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    }

function toggleSelectAll() {
        const pendentes = filteredTransactions.filter(t => t.status !== 'PAGO');
        
        if (selectedIds.length === pendentes.length && pendentes.length > 0) {
            setSelectedIds([]); // Se já estiverem todas selecionadas, limpa
        } else {
            setSelectedIds(pendentes.map(t => t.id)); // Seleciona APENAS as pendentes
        }
    }

    async function handleBulkPay() {
        if (!window.confirm(`Dar baixa oficial em ${selectedIds.length} transações simultaneamente?`)) return;
        setIsSubmitting(true);
        const tId = toast.loading(`Liquidando ${selectedIds.length} faturas...`);
        try {
            await Promise.all(selectedIds.map(id => {
                const formData = new FormData();
                formData.append('status', 'PAGO');
                return api.put(`/transactions/${id}`, formData);
            }));
            toast.success("Baixas em lote realizadas com sucesso!", { id: tId });
            setSelectedIds([]); 
            mutate();
        } catch { 
            toast.error("Erro no processamento em lote.", { id: tId }); 
            mutate(); // parte pode ter sido baixada: a tela mostra o que ficou
        } finally { 
            setIsSubmitting(false); 
        }
    }

    // --- AÇÕES DA LISTA ---
    function handleOpenNew() { setEditing(null); setIsModalOpen(true); }
    function handleEdit(t) { setEditing(t); setIsModalOpen(true); }

    async function handleDelete(id) { 
        if (window.confirm("Deseja excluir esta transação permanentemente?")) { 
            try { 
                await api.delete(`/transactions/${id}`); 
                mutate(); 
                toast.success("Removido com sucesso!"); 
            } catch { 
                toast.error("Erro ao eliminar transação."); 
            } 
        } 
    }

    async function handleMarkAsPaid(t) { 
        if (!window.confirm(`Dar baixa em: ${t.title || t.description}?`)) return; 
        const toastId = toast.loading('Processando baixa...'); 
        try { 
            const formData = new FormData(); 
            formData.append('status', 'PAGO'); 
            await api.put(`/transactions/${t.id}`, formData); 
            mutate(); 
            toast.success("Baixa realizada com sucesso!", { id: toastId }); 
        } catch { 
            toast.error("Erro ao dar baixa.", { id: toastId }); 
        } 
    }

    // Cria a cobrança do mês (vence dia 10) para cada cliente ativo com honorário combinado.
    // Rodar de novo no mesmo mês não duplica. Também atualiza quem está inadimplente.
    async function handleGenerateFees() {
        const label = `${MONTHS_BR[currentMonth - 1]}/${currentYear}`;
        if (!window.confirm(`Gerar os honorários de ${label} para os clientes ativos? Quem já tem a cobrança do mês não é duplicado. Nos meses seguintes ela é gerada sozinha.`)) return;

        const tId = toast.loading("Gerando honorários...");
        try {
            const { data } = await api.post('/fees/generate', { month: currentMonth, year: currentYear });
            toast.success(`${data.created} cobranças geradas, ${data.skipped} já existiam.`, { id: tId });
            mutate();
        } catch (error) { toast.error(error.response?.data?.error || "Falha ao gerar honorários.", { id: tId }); }
    }

    async function handleUndoReconcile(transactionId) {
        if (!window.confirm("Desfazer a conciliação deste lançamento? Ele volta a ficar pendente.")) return;
        try {
            await api.post('/reconciliation/undo', { transactionId });
            mutate();
            toast.success("Conciliação desfeita.");
        } catch (error) { toast.error(error.response?.data?.error || "Falha ao desfazer.");}
    }

    const reportData = { transactions, filteredTransactions, filteredSummary, user, isClient, selectedCompany, clientFilter, clients, showAllTime, currentMonth, currentYear };

    if (error) return <div style={{ padding: 40, color: 'red' }}>Erro ao carregar dados financeiros. O servidor pode estar indisponível.</div>;

    // O extrato pode ser de outro mês: a conciliação olha todos os pendentes.
    const { data: allTransactions, mutate: mutateAll } = useSWR(isOfxModalOpen && queryCompany ? `/transactions?companyId=${queryCompany}` : null, fetcher);
    const pendingTransactions = allTransactions ? allTransactions.filter(t => t.status !== 'PAGO') : [];

    if (isClient && clients && !myClientRecord && !transactions) {
        return (
          <Container style={{ textAlign: 'center', padding: 60 }}>
            <ShieldAlert size={48} color="var(--fg-e53e3e, #c53030)" style={{ marginBottom: 16 }} />
            <h2>Acesso Pendente</h2>
            <p>Os seus dados financeiros estão a ser configurados. Fale com o seu contador.</p>
          </Container>
        );
    }

    return (
        <Page>
            <PageHeader>
                <h1>Financeiro</h1>
                    <HeaderActions data-open={showOptions}>
                        {!isClient && (
                          <SecondaryButton type="button" className="extra" onClick={() => { setIsOfxModalOpen(true); }}>
                            <LinkIcon size={18} /> Conciliar Extrato (OFX)
                          </SecondaryButton>
                        )}
                        {!isClient && !showAllTime && (
                          <SecondaryButton type="button" className="extra" onClick={handleGenerateFees}>
                            <Repeat size={18} /> Gerar honorários do mês
                          </SecondaryButton>
                        )}
                        <SecondaryButton type="button" className="extra" onClick={() => exportCSV(reportData)} disabled={!transactions}>
                          <Download size={18} /> Excel (CSV)
                        </SecondaryButton>
                        <SecondaryButton type="button" className="extra" onClick={() => exportPDF(reportData)} disabled={!transactions}>
                          <FileText size={18} /> Relatório PDF
                        </SecondaryButton>
                        {!isClient && (
                          <PrimaryButton type="button" className="main" onClick={handleOpenNew} disabled={!transactions}>
                            <Plus size={20} /> Nova Transação
                          </PrimaryButton>
                        )}
                        <SecondaryButton type="button" className="toggle" aria-expanded={showOptions} onClick={() => setShowOptions(!showOptions)}>
                          <MoreHorizontal size={18} /> {showOptions ? 'Menos opções' : 'Mais opções'}
                        </SecondaryButton>
                    </HeaderActions>
            </PageHeader>

            <Filters data-open={showFilters} style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', width: '100%', marginBottom: 16 }}>
                    <SearchContainer style={{ flex: '1 1 250px', maxWidth: 'none', margin: 0 }}>
                      <Search size={20} color="var(--fg-a0aec0, #66748a)" />
                      <input placeholder="Procurar por descrição ou cliente..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} disabled={!transactions} />
                    </SearchContainer>
                    <SecondaryButton type="button" className="toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
                      <SlidersHorizontal size={18} /> {showFilters ? 'Esconder filtros' : 'Filtros'}
                    </SecondaryButton>
                    
                    {/* O NOVO FILTRO DE CATEGORIAS EM FORMATO DROPDOWN */}
                    <select aria-label="Categoria" 
                      className="extra"
                      value={filterCategory} 
                      onChange={e => setFilterCategory(e.target.value)} 
                      style={filterStyle}
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat === 'Todos' ? 'Todas as Categorias' : cat}</option>
                      ))}
                    </select>

                    {/* SELECT DE CLIENTES */}
                    {!isClient && (
                      <select aria-label="Cliente" 
                        className="extra"
                        value={clientFilter} 
                        onChange={e => setClientFilter(e.target.value)} 
                        style={filterStyle}
                      >
                        <option value="">Tudo (escritório e clientes)</option>
                        <option value="CLIENTES">Consolidado de Clientes (BPO)</option>
                        <option value="INTERNO">Caixa Interno do Escritório</option>
                        {clients?.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                      </select>
                    )}

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <MonthNavigator style={{ opacity: showAllTime ? 0.4 : 1, pointerEvents: showAllTime ? 'none' : 'auto', margin: 0 }}>
                          <button type="button" aria-label="Mês anterior" onClick={handlePreviousMonth}><ChevronLeft size={20} /></button>
                          <span>{MONTHS_BR[currentMonth - 1]} de {currentYear}</span>
                          <button type="button" aria-label="Próximo mês" onClick={handleNextMonth}><ChevronRight size={20} /></button>
                        </MonthNavigator>
                        <button className="extra" onClick={() => setShowAllTime(!showAllTime)} style={{ height: 48, padding: '0 16px', borderRadius: 8, border: '1px solid', background: showAllTime ? 'var(--bg-ebf8ff, #ebf8ff)' : 'var(--bg-ffffff, white)', color: showAllTime ? 'var(--fg-3182ce, #2563eb)' : 'var(--fg-718096, #5a6678)', borderColor: showAllTime ? '#2563eb' : 'var(--bd-e2e8f0, #e2e8f0)', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
                          {showAllTime ? 'Filtrar por Mês' : 'Todo o Histórico'}
                        </button>
                    </div>
                </div>

                <FilterGroup className="extra" role="group" aria-label="Situação" style={{ flexWrap: 'wrap' }}>
                  {[['Todos', 'Todas as Situações'], ['Pendentes', 'Apenas Pendentes'], ['Pagos', 'Apenas Pagos']].map(([value, label]) => (
                    <FilterButton key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>
                      {label}
                    </FilterButton>
                  ))}
                </FilterGroup>
            </Filters>

            {!transactions ? (
               <><SummaryContainer><SkeletonRow style={{ height: 120 }} /><SkeletonRow style={{ height: 120 }} /><SkeletonRow style={{ height: 120 }} /></SummaryContainer><TableContainer style={{ padding: 24 }}><SkeletonRow /><SkeletonRow /><SkeletonRow /><SkeletonRow /></TableContainer></>
            ) : (
                <>
                    <Summary filteredSummary={filteredSummary} isClient={isClient} hasRows={filteredTransactions.length > 0} />

                    {filteredTransactions.length === 0 ? (<p style={{textAlign: 'center', marginTop: 40, color: 'var(--fg-a0aec0, #66748a)'}}>Nenhuma movimentação encontrada neste período.</p>) : (
                        <TransactionTable
                            filteredTransactions={filteredTransactions} isClient={isClient} selectedIds={selectedIds}
                            onToggle={toggleSelect} onToggleAll={toggleSelectAll} onPix={setPixTransaction} onPay={handleMarkAsPaid}
                            onUndoReconcile={handleUndoReconcile} onEdit={handleEdit} onDelete={handleDelete}
                        />
                    )}
                </>
            )}

            {/* BARRA FLUTUANTE DE AÇÕES EM MASSA */}
            {selectedIds.length > 0 && !isClient && (
              <div style={{ position: 'fixed', bottom: 40, left: '50%', transform: 'translateX(-50%)', background: '#2d3748', color: 'white', padding: '16px 32px', borderRadius: 50, display: 'flex', gap: 24, alignItems: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', zIndex: 1000 }}>
                <span style={{ fontWeight: 600, fontSize: 16 }}>{selectedIds.length} transações selecionadas</span>
                <button onClick={handleBulkPay} disabled={isSubmitting} style={{ background: '#27774b', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 12, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: '0.2s' }}>
                  {isSubmitting ? 'Processando...' : <><CheckCircle size={18} /> Dar Baixa em Todas</>}
                </button>
              </div>
            )}

            {pixTransaction && <PixModal transaction={pixTransaction} isClient={isClient} onClose={() => setPixTransaction(null)} onSent={mutate} />}

            {isOfxModalOpen && !isClient && <OfxModal pendingTransactions={pendingTransactions} onClose={() => setIsOfxModalOpen(false)} onChanged={() => { mutate(); mutateAll(); }} />}

            {isModalOpen && !isClient && (
                <TransactionModal
                    transaction={editing} clients={clients} categories={categories} companyId={queryCompany}
                    onClose={() => setIsModalOpen(false)} onSaved={mutate}
                />
            )}
        </Page>
    );
}

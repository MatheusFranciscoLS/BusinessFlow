import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDownCircle, ArrowUpCircle, Repeat } from 'lucide-react';
import api from '../../services/api';
import { ModalOverlay, ModalContent, FormGroup, TransactionTypeContainer, RadioBox, ModalActions, FormRow } from './styles';
import { useEsc } from '../../utils/useEsc';

const selectStyle = { padding: '0 40px 0 16px', borderRadius: '8px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', background: 'var(--bg-f7fafc, #f7fafc) url("data:image/svg+xml;utf8,<svg fill=\'%23a0aec0\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 12px center', WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', cursor: 'pointer' };

// Sem "transaction" é um lançamento novo. O componente é montado a cada abertura.
export default function TransactionModal({ transaction, clients, categories, companyId, onClose, onSaved }) {
    const [title, setTitle] = useState(transaction ? transaction.title || transaction.description : '');
    const [price, setPrice] = useState(transaction ? transaction.amount || 0 : '');
    const [category, setCategory] = useState(transaction?.category || '');
    const [type, setType] = useState(!transaction || transaction.type === 'entrada' ? 'income' : transaction.type === 'saida' ? 'outcome' : transaction.type);
    const [date, setDate] = useState(transaction?.date ? new Date(transaction.date).toISOString().split('T')[0] : '');
    const [status, setStatus] = useState(transaction?.status || 'PAGO');
    const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || '');
    const [clientId, setClientId] = useState(transaction?.clientId || '');
    const [file, setFile] = useState(null);
    const [isRecurring, setIsRecurring] = useState(false);
    const [installments, setInstallments] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSave(e) {
        e.preventDefault();
    if (isSubmitting) return;

    // Bloqueador de Arquivo Pesado (Máx 5MB)
    if (file && file.size > 5242880) {
        return toast.error("O comprovante é muito pesado! O limite máximo é de 5MB.");
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Salvando transação...');
    try {
        const apiType = type === 'income' ? 'entrada' : 'saida';
        const formData = new FormData();
        formData.append('title', title); 
        formData.append('amount', price);
        formData.append('category', category || 'Geral'); 
        formData.append('type', apiType); 

        // Trava de Fuso Horário para a Data
        formData.append('date', new Date(`${date}T12:00:00Z`).toISOString()); 
        formData.append('status', status); 
        formData.append('companyId', companyId);

        if (paymentMethod) formData.append('paymentMethod', paymentMethod); 
        if (clientId || transaction) formData.append('clientId', clientId); 
        if (!transaction && isRecurring) formData.append('installments', installments);
        if (file) formData.append('file', file);

        if (transaction) {
            await api.put(`/transactions/${transaction.id}`, formData);
        } else {
            await api.post('/transactions', formData);
        }

        onClose();
        onSaved();
        toast.success("Lançamento guardado com sucesso!", { id: toastId });
    } catch { 
        toast.error("Erro ao salvar dados.", { id: toastId }); 
    } finally { 
        setIsSubmitting(false); 
    }
    }

    useEsc(isSubmitting ? null : onClose);

    return (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Lançamento">
            <ModalContent style={{ maxWidth: 650 }}>
                <h2 style={{ marginBottom: 20 }}>{transaction ? 'Editar' : 'Novo Lançamento'} Financeiro</h2>
                <form onSubmit={handleSave}>

                    <TransactionTypeContainer style={{ marginBottom: 24 }}>
                        <RadioBox type="button" onClick={() => setType('income')} $isActive={type === 'income' || type === 'entrada'} $activeColor="green">
                          <ArrowUpCircle size={24} color="var(--fg-12a454, #0f7a3f)" /> <span>Receita (Entrada)</span>
                        </RadioBox>
                        <RadioBox type="button" onClick={() => setType('outcome')} $isActive={type === 'outcome' || type === 'saida'} $activeColor="red">
                          <ArrowDownCircle size={24} color="var(--fg-e52e4d, #e52e4d)" /> <span>Despesa (Saída)</span>
                        </RadioBox>
                    </TransactionTypeContainer>

                    {/* 1ª LINHA: Descrição e Valor */}
                    <FormRow $columns="2fr 1fr">
                      <FormGroup>
                        <label htmlFor="lancamento-descricao-do-lancamento">Descrição do Lançamento *</label>
                        <input id="lancamento-descricao-do-lancamento" value={title} onChange={e => setTitle(e.target.value)} required placeholder="Ex: Honorários Mensais" />
                      </FormGroup>
                      <FormGroup>
                        <label htmlFor="lancamento-valor">Valor (R$) *</label>
                        <input id="lancamento-valor" type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required />
                      </FormGroup>
                    </FormRow>

                    {/* CLIENTE: Ocupa a linha toda */}
                    <FormGroup>
                      <label htmlFor="lancamento-vincular-a-um">Vincular a um Cliente (Opcional)</label>
                      <select id="lancamento-vincular-a-um" value={clientId} onChange={e => setClientId(e.target.value)} style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', background: 'var(--bg-f7fafc, #f7fafc)' }}>
                        <option value="">Não vincular (Despesa Interna do Escritório)</option>
                        {clients?.map(c => (<option key={c.id} value={c.id}>{c.fullName}</option>))}
                      </select>
                    </FormGroup>

                    {/* 2ª LINHA: Categoria e Data */}
                    <FormRow>
                      <FormGroup>
                        <label htmlFor="lancamento-categoria">Categoria (Selecione ou digite uma nova) *</label>
                        <input id="lancamento-categoria" 
                          list="categorias-dinamicas"
                          value={category} 
                          onChange={e => setCategory(e.target.value)} 
                          required 
                          placeholder="Ex: Software, Impostos, Material..."
                          style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', width: '100%' }}
                        />
                        <datalist id="categorias-dinamicas">
                          {categories.filter(c => c !== 'Todos').map(c => (
                              <option key={c} value={c} />
                          ))}
                          {(type === 'income' || type === 'entrada') ? (
                              <><option value="Honorários Contábeis" /><option value="Serviços Extras" /></>
                          ) : (
                              <><option value="Folha de Pagamento" /><option value="Impostos" /><option value="Despesas Fixas" /></>
                          )}
                        </datalist>
                      </FormGroup>
                      <FormGroup>
                        <label htmlFor="lancamento-data-de-vencimento">Data de Vencimento *</label>
                        <input id="lancamento-data-de-vencimento" type="date" value={date} onChange={e => setDate(e.target.value)} required />
                      </FormGroup>
                    </FormRow>

                    {/* RECORRÊNCIA (Apenas ao criar novo) */}
                    {!transaction && (
                      <div style={{ background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-edf2f7, #edf2f7)', padding: '16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600, color: 'var(--fg-2d3748, #2d3748)' }}>
                          <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                          <Repeat size={18} color="var(--fg-3182ce, #2563eb)" /> Lançamento Recorrente (Mensalidade)
                        </label>
                        {isRecurring && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '26px' }}>
                            <span style={{ fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)' }}>Repetir por</span>
                            <input type="number" min="2" max="60" value={installments} onChange={(e) => setInstallments(e.target.value)} style={{ width: '80px', padding: '8px', borderRadius: '6px', border: '1px solid var(--bd-cbd5e0, #cbd5e0)' }} />
                            <span style={{ fontSize: '13px', color: 'var(--fg-4a5568, #4a5568)' }}>meses</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3ª LINHA: Situação e Meio de Pagamento */}
                    <FormRow>
                      <FormGroup>
                        <label htmlFor="lancamento-situacao">Situação</label>
                        <select id="lancamento-situacao" value={status} onChange={e => setStatus(e.target.value)} style={selectStyle}>
                          <option value="PAGO">Pago (Em Caixa)</option>
                          <option value="PENDENTE">Pendente</option>
                          <option value="ATRASADO">Atrasado</option>
                          <option value="EM ANÁLISE">Em análise</option>
                        </select>
                      </FormGroup>
                      <FormGroup>
                        <label htmlFor="lancamento-meio-de-pagamento">Meio de Pagamento</label>
                        <select id="lancamento-meio-de-pagamento" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={selectStyle}>
                          <option value="">Não informado</option>
                          <option value="PIX">PIX</option>
                          <option value="Boleto Bancário">Boleto</option>
                        </select>
                      </FormGroup>
                    </FormRow>

                    {/* COMPROVANTE */}
                    <FormGroup>
                      <label htmlFor="lancamento-comprovante">Comprovante (Imagem/PDF)</label>
                      <input id="lancamento-comprovante" type="file" onChange={e => setFile(e.target.files[0])} accept="image/*,application/pdf" style={{ padding: 8, background: 'var(--bg-f7fafc, #f7fafc)' }}/>
                    </FormGroup>

                    {/* BOTÕES DE AÇÃO */}
                    <ModalActions>
                      <button type="button" className="cancel" onClick={onClose} disabled={isSubmitting}>Cancelar</button>
                      <button type="submit" className="save" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Confirmar Lançamento'}</button>
                    </ModalActions>
                </form>
            </ModalContent>
        </ModalOverlay>
    );
}

import React, { useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Search, Plus, Edit, CalendarClock } from 'lucide-react';
import { ModalOverlay, ModalContent, FormGroup, ModalActions, FormRow } from './styles';
import { maskCPFOrCNPJ, maskPhone, maskCurrency, unmaskCurrency } from '../../utils/masks';
import { useEsc } from '../../utils/useEsc';

function initialForm(client) {
  if (!client.id) return { fullName: '', document: '', taxRegime: 'Simples Nacional', monthlyFee: '', status: 'ATIVO', email: '', phone: '', certificateExpiry: '' };
  const feeString = client.monthlyFee ? (client.monthlyFee).toFixed(2).replace('.', '') : '0';
  return {
    fullName: client.fullName,
    document: maskCPFOrCNPJ(client.document || ''),
    taxRegime: client.taxRegime || 'Simples Nacional',
    monthlyFee: maskCurrency(feeString),
    status: client.status,
    email: client.email || '',
    phone: maskPhone(client.phone || ''),
    certificateExpiry: client.certificateExpiry ? client.certificateExpiry.substring(0, 10) : '',
  };
}

// client vazio ({}) = cliente novo.
export default function CustomerModal({ client, companyId, onClose, onSaved }) {
  const editingId = client.id;
  const [form, setForm] = useState(() => initialForm(client));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchingCnpj, setIsSearchingCnpj] = useState(false);
  useEsc(isSubmitting ? null : onClose);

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
      companyId,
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
      onClose();
      onSaved();
    } catch (err) { 
      toast.error('Erro ao salvar.', { id: tId }); 
    } finally {
      setIsSubmitting(false); // Liberta o botão independentemente de sucesso ou erro
    }
  }

  return (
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
            <button type="button" className="cancel" onClick={onClose} disabled={isSubmitting}>Cancelar</button>
            <button type="submit" className="save" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar Dossiê'}
            </button>
          </ModalActions>
        </form>
      </ModalContent>
    </ModalOverlay>
  );
}

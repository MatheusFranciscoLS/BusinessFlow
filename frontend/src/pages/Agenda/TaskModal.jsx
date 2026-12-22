import React, { useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Calendar, Repeat } from 'lucide-react';
import { ModalOverlay, ModalContent, FormGroup, FormRow } from './styles';
import { useEsc } from '../../utils/useEsc';

export default function TaskModal({ clients, companyId, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'NORMAL', dueDate: '', clientId: '' });
  const [isRecurring, setIsRecurring] = useState(false);
  const [installments, setInstallments] = useState(1);
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [isSaving, setIsSaving] = useState(false);
  useEsc(isSaving ? null : onClose);

  async function handleCreateTask(e) {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const tId = toast.loading("Criando prazo...");
    try {
      await api.post('/tasks', { ...form, companyId, installments: isRecurring ? installments : 1 });
      toast.success("Obrigação criada!", { id: tId });
      onClose();
      onSaved();
    } catch (err) { toast.error("Erro ao criar obrigação.", { id: tId }); }
    finally { setIsSaving(false); }
  }

  return (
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
            <button type="button" onClick={onClose} disabled={isSaving} style={{ background: 'var(--bg-edf2f7, #edf2f7)', color: 'var(--fg-4a5568, #4a5568)', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Cancelar</button>
            <button type="submit" disabled={isSaving} style={{ background: '#2563eb', color: 'white', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 600, cursor: 'pointer' }}>Salvar no Quadro</button>
          </div>
        </form>
      </ModalContent>
    </ModalOverlay>
  );
}

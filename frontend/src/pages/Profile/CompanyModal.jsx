import React, { useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FormGrid, FormGroup, ModalOverlay, ModalContent, ModalActions } from './styles';
import { maskCPFOrCNPJ } from '../../utils/masks';
import { useEsc } from '../../utils/useEsc';

// company vazio ({}) = empresa nova.
export default function CompanyModal({ company, onClose, onSaved }) {
  const editingCompanyId = company.id;
  const [companyName, setCompanyName] = useState(company.name || '');
  const [companyDocument, setCompanyDocument] = useState(company.document || '');
  const [companyPixKey, setCompanyPixKey] = useState(company.pixKey || '');
  const [companyReminders, setCompanyReminders] = useState(!!company.billingReminders);
  const [isSaving, setIsSaving] = useState(false);
  useEsc(isSaving ? null : onClose);

  async function handleSaveCompany(e) {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const tId = toast.loading('Salvando dados da empresa...');
    try {
      const payload = { name: companyName, document: companyDocument, pixKey: companyPixKey, billingReminders: companyReminders };
      if (editingCompanyId) {
        await api.put(`/companies/${editingCompanyId}`, payload);
      } else {
        await api.post('/companies', payload);
      }
      toast.success('Empresa salva com sucesso!', { id: tId });
      onClose();
      onSaved();
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao salvar os dados.', { id: tId });
      setIsSaving(false);
    }
  }

  return (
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
            <button type="button" className="cancel" onClick={onClose} disabled={isSaving}>Cancelar</button>
            <button type="submit" className="save" disabled={isSaving}>Confirmar Estrutura</button>
          </ModalActions>
        </form>
      </ModalContent>
    </ModalOverlay>
  );
}

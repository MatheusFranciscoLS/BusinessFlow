import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import api, { openProtectedFile } from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import {
  UploadCloud, FileText, Download, Trash2,
  Search, Filter, Folder, Building2, CheckCircle,
  Image as ImageIcon, Clock
} from 'lucide-react';

import RequestedDocuments from '../../components/RequestedDocuments';
import {
  Container, SearchBar, SelectFilter, FilterContainer,
  DocsGrid, DocCard, ModalOverlay, ModalContent, FormGroup, ModalActions
} from './styles';
import { PageHeader, PrimaryButton, Waiting } from '../../components/ui';
import { useEsc } from '../../utils/useEsc';

const fetcher = (url) => api.get(url).then(res => res.data);
const CATEGORIES = ["Societário (Contrato Social)", "Fiscal e Tributário", "Alvarás e Licenças", "Trabalhista / RH", "Outros"];
const FILTER_CATEGORIES = [...CATEGORIES, "Enviado pelo cliente"];

export default function Documents() {
  const { user, selectedCompany } = useAuth();
  const isClient = user?.role === 'CLIENT';
  const queryCompany = isClient ? user.companyAccessId : selectedCompany?.id;

  const queryParams = queryCompany
    ? `?companyId=${queryCompany}&role=${user?.role}&userEmail=${user?.email}`
    : null;

  const { data: clients } = useSWR(!isClient && queryCompany ? `/clients?companyId=${queryCompany}` : null, fetcher);
  const { error: documentsError, data: documents, mutate } = useSWR(queryParams ? `/documents${queryParams}` : null, fetcher);

  const [searchTerm, setSearchTerm] = useState('');
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.has('busca')) setSearchTerm(params.get('busca'));
  }, [params]);
  const [filterCategory, setFilterCategory] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useEsc(isModalOpen && !isSaving ? () => setIsModalOpen(false) : null);
  const [form, setForm] = useState({ name: '', category: 'Societário (Contrato Social)', clientId: '', file: null });

  const filteredDocs = useMemo(() => {
    if (!documents) return [];
    return documents.filter(doc => {
      const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.client && doc.client.fullName.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = filterCategory === '' || doc.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [documents, searchTerm, filterCategory]);

  async function handleUpload(e) {
    if (form.file && form.file.size > 5242880) {
      return toast.error("O arquivo é muito pesado! O limite máximo é de 5MB.");
    }

    e.preventDefault();
    if (!form.file) return toast.error("Anexe um arquivo.");
    if (!isClient && !form.clientId) return toast.error("Selecione o cliente dono deste documento.");

    if (isSaving) return;
    setIsSaving(true);
    const tId = toast.loading("Criptografando e enviando para o Cofre...");
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('category', form.category);
      formData.append('file', form.file);
      formData.append('companyId', queryCompany);
      formData.append('clientId', form.clientId);

      // O cliente do portal envia pela rota própria: o servidor define o dono e a pasta.
      await api.post(isClient ? '/portal/documents' : '/documents', formData);
      toast.success("Documento guardado com sucesso!", { id: tId });
      setIsModalOpen(false);
      setForm({ name: '', category: 'Societário (Contrato Social)', clientId: '', file: null });
      mutate();
    } catch (err) {
      toast.error("Erro ao fazer upload.", { id: tId });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmRead(id) {
    const tId = toast.loading("Confirmando leitura...");
    try {
      await api.put(`/documents/${id}/read`);
      toast.success("Leitura confirmada com sucesso!", { id: tId });
      mutate();
    } catch (err) {
      toast.error("Erro ao confirmar leitura.", { id: tId });
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Atenção: Excluir este documento vai removê-lo do portal do cliente. Deseja continuar?")) return;
    const tId = toast.loading("Excluindo...");
    try {
      await api.delete(`/documents/${id}`);
      toast.success("Documento excluído.", { id: tId });
      mutate();
    } catch (error) {
      toast.error("Erro ao excluir.", { id: tId });
    }
  }

  async function handleSignDocument(id) {
    if (!window.confirm("Ao assinar, será gerado um certificado legal com o seu IP. Deseja continuar?")) return;

    const tId = toast.loading("Gerando hash de segurança...");
    try {
      await api.put(`/documents/${id}/sign`);
      toast.success("Documento assinado com validade legal!", { id: tId });
      mutate(); // Atualiza a tela automaticamente
    } catch (error) {
      toast.error(error.response?.data?.error || "Erro ao assinar documento.", { id: tId });
    }
  }


  return (
    <Container>
      <PageHeader>
        <h1>Cofre Digital (GED)</h1>
        <PrimaryButton type="button" onClick={() => setIsModalOpen(true)}>
          <UploadCloud size={18} /> {isClient ? 'Enviar ao escritório' : 'Novo Documento'}
        </PrimaryButton>
      </PageHeader>

      {isClient && <RequestedDocuments onUploaded={() => mutate()} />}

      {/* FILTROS QUE ESTICAM NO MOBILE */}
      <FilterContainer>
        <SearchBar>
          <Search size={18} color="var(--fg-a0aec0, #66748a)" style={{ marginRight: 8 }} />
          <input placeholder="Procurar por nome do documento ou cliente..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </SearchBar>
        <div className="select-wrapper">
          <Filter size={18} color="var(--fg-718096, #5a6678)" style={{ marginRight: 8 }} />
          <SelectFilter aria-label="Filtrar por pasta" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">Todas as Pastas</option>
            {FILTER_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </SelectFilter>
        </div>
      </FilterContainer>

      {!documents ? (
        <Waiting error={documentsError}><p style={{ color: 'var(--fg-a0aec0, #66748a)', textAlign: 'center' }}>Abrindo o cofre...</p></Waiting>
      ) : filteredDocs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 80, background: 'var(--bg-ffffff, white)', borderRadius: 12, border: '1px dashed var(--bd-cbd5e0, #cbd5e0)' }}>
          <Folder size={48} color="#cbd5e0" style={{ marginBottom: 16 }} />
          <h2 style={{ color: 'var(--fg-4a5568, #4a5568)', margin: '0 0 8px 0' }}>Cofre Vazio</h2>
          <p style={{ color: 'var(--fg-a0aec0, #66748a)', margin: 0 }}>{isClient ? "O seu contador ainda não partilhou documentos consigo." : "Nenhum documento encontrado. Clique em Novo Documento para começar."}</p>
        </div>
      ) : (
        <DocsGrid>
          {filteredDocs.map(doc => {
            const isPdf = doc.fileUrl?.toLowerCase().includes('.pdf') || doc.name.toLowerCase().includes('.pdf');
            const isImage = doc.fileUrl?.toLowerCase().match(/\.(jpeg|jpg|gif|png)$/) != null || doc.name.toLowerCase().match(/\.(jpeg|jpg|gif|png)$/) != null;

            const iconBg = isPdf ? 'var(--bg-fff5f5, #fff5f5)' : isImage ? 'var(--bg-faf5ff, #faf5ff)' : 'var(--bg-ebf8ff, #ebf8ff)';
            const iconColor = isPdf ? 'var(--fg-e53e3e, #c53030)' : isImage ? 'var(--fg-805ad5, #805ad5)' : 'var(--fg-3182ce, #2563eb)';
            const IconComponent = isImage ? ImageIcon : FileText;

            return (
              <DocCard key={doc.id}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                  <div style={{ background: iconBg, padding: 12, borderRadius: 8, color: iconColor }}>
                    <IconComponent size={24} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ margin: '0 0 4px 0', color: 'var(--fg-2d3748, #2d3748)', fontSize: 16 }}>{doc.name}</h2>
                    <span style={{ fontSize: 11, fontWeight: 700, background: 'var(--bg-edf2f7, #edf2f7)', padding: '2px 8px', borderRadius: 12, color: 'var(--fg-4a5568, #4a5568)' }}>{doc.category}</span>
                  </div>
                </div>

                {/* RODAPÉ À PROVA DE MOBILE */}
                <div className="card-footer">
                  <div className="footer-info">
                    {!isClient && doc.client && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Building2 size={12} /> {doc.client.fullName}</span>}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{new Date(doc.createdAt).toLocaleDateString('pt-BR')}</span>

                      {!isClient && (
                        doc.readAt ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--bg-f0fff4, #f0fff4)', color: 'var(--fg-276749, #276749)', padding: '2px 8px', borderRadius: 12, fontWeight: 700, fontSize: 10 }} title={`Lido em ${new Date(doc.readAt).toLocaleString('pt-BR')}`}>
                            <CheckCircle size={10} /> Lido
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--bg-fffff0, #fffff0)', color: 'var(--fg-d69e2e, #8a5d0a)', padding: '2px 8px', borderRadius: 12, fontWeight: 700, fontSize: 10, border: '1px solid var(--bd-fbd38d, #fbd38d)' }} title="O cliente ainda não confirmou leitura">
                            <Clock size={10} /> Não lido
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  <div className="footer-actions">
                    {doc.isSigned ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg-f0fff4, #f0fff4)', color: 'var(--fg-276749, #276749)', padding: '6px 12px', borderRadius: 12, fontWeight: 700, fontSize: 12, border: '1px solid var(--bd-9ae6b4, #9ae6b4)' }} title="Assinado Eletronicamente">
                        <CheckCircle size={14} /> Assinado
                      </span>
                    ) : isClient ? (
                      <button onClick={() => handleSignDocument(doc.id)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#2563eb', color: 'white', padding: '6px 12px', borderRadius: 6, fontWeight: 700, fontSize: 12, border: 'none', cursor: 'pointer', transition: '0.2s' }}>
                        Assinar
                      </button>
                    ) : null}
                    {isClient && !doc.readAt && (
                      <button onClick={() => handleConfirmRead(doc.id)} style={{ background: 'var(--bg-f0fff4, #f0fff4)', border: '1px solid var(--bd-9ae6b4, #9ae6b4)', padding: 8, borderRadius: 6, color: 'var(--fg-276749, #276749)', cursor: 'pointer', transition: '0.2s' }} title="Confirmar leitura">
                        <CheckCircle size={18} />
                      </button>
                    )}

                    <button onClick={() => openProtectedFile(`/documents/${doc.id}/file`).catch(() => toast.error('Não foi possível abrir o arquivo.'))} style={{ background: 'var(--bg-f7fafc, #f7fafc)', border: '1px solid var(--bd-e2e8f0, #e2e8f0)', padding: 8, borderRadius: 6, color: 'var(--fg-3182ce, #2563eb)', display: 'flex', transition: '0.2s', cursor: 'pointer' }} title="Baixar/Visualizar">
                      <Download size={18} />
                    </button>

                    {!isClient && (
                      <button onClick={() => handleDelete(doc.id)} style={{ background: 'var(--bg-fff5f5, #fff5f5)', border: '1px solid var(--bd-fed7d7, #fed7d7)', padding: 8, borderRadius: 6, color: 'var(--fg-e53e3e, #c53030)', cursor: 'pointer', transition: '0.2s' }} title="Excluir Documento">
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </DocCard>
            );
          })}
        </DocsGrid>
      )}

      {/* MODAL DE UPLOAD */}
      {isModalOpen && (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Documento">
          <ModalContent>
            <h2 style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}><UploadCloud color="var(--fg-3182ce, #2563eb)" /> {isClient ? 'Enviar documento ao escritório' : 'Salvar Documento'}</h2>
            <form onSubmit={handleUpload}>

              {!isClient && (
                <FormGroup>
                  <label htmlFor="documento-vincular-a-qual">Vincular a qual Cliente?</label>
                  <select id="documento-vincular-a-qual" value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })} required>
                    <option value="">Selecione o dono do documento...</option>
                    {clients?.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                  </select>
                </FormGroup>
              )}

              <FormGroup>
                <label htmlFor="documento-nome-do-ficheiro">Nome do Ficheiro (Ex: Contrato Social 2026)</label>
                <input id="documento-nome-do-ficheiro" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </FormGroup>

              {!isClient && (
                <FormGroup>
                  <label htmlFor="documento-pasta-categoria">Pasta / Categoria</label>
                  <select id="documento-pasta-categoria" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormGroup>
              )}

              <FormGroup style={{ marginTop: 16 }}>
                <label htmlFor="documento-anexar-o-pdf">Anexar o PDF ou Imagem</label>
                <div style={{ border: '2px dashed var(--bd-cbd5e0, #cbd5e0)', padding: '24px', borderRadius: '8px', textAlign: 'center', cursor: 'pointer', position: 'relative', background: 'var(--bg-f7fafc, #f7fafc)' }}>
                  <input id="documento-anexar-o-pdf" type="file" onChange={e => setForm({ ...form, file: e.target.files[0] })} accept={isClient ? ".pdf,.png,.jpg,.jpeg,.xml,.ofx,.csv,.xlsx,.xls,.docx,.doc,.txt" : "image/*,application/pdf"} style={{ opacity: 0, position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: 'pointer' }} required />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--fg-4a5568, #4a5568)' }}>
                    <UploadCloud size={28} style={{ marginBottom: 8, color: 'var(--fg-3182ce, #2563eb)' }} />
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{form.file ? form.file.name : "Clique ou arraste o arquivo para aqui"}</span>
                  </div>
                </div>
              </FormGroup>

              {/* BOTÕES DE AÇÃO EMPILHÁVEIS NO MOBILE */}
              <ModalActions>
                <button type="button" className="cancel" onClick={() => setIsModalOpen(false)} disabled={isSaving}>Cancelar</button>
                <button type="submit" className="save" disabled={isSaving}>Salvar no Cofre</button>
              </ModalActions>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}
    </Container>
  );
}
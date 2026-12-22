import { onActivate } from '../../utils/onActivate';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Link as LinkIcon, UploadCloud, Wand2 } from 'lucide-react';
import api from '../../services/api';
import { ModalOverlay, ModalContent } from './styles';
import { formatCurrency, formatDateDisplay, isIncomeType } from './format';
import { useEsc } from '../../utils/useEsc';

export default function OfxModal({ pendingTransactions, onClose, onChanged }) {
    const [bankTransactions, setBankTransactions] = useState([]);
    const [selectedBankTx, setSelectedBankTx] = useState(null);
    const [selectedSystemTx, setSelectedSystemTx] = useState(null);
    const [autoMatches, setAutoMatches] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleOfxUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const tId = toast.loading("Lendo e interpretando arquivo OFX...");
        try {
            const formData = new FormData();
            formData.append('file', file);

            const { data } = await api.post('/ofx/parse', formData);
            setBankTransactions(data);
            toast.success(`Leitura concluída: ${data.length} movimentos encontrados no banco!`, { id: tId });

        } catch (error) {
            const msg = error.response?.data?.error || "Erro de conexão com o servidor na leitura do OFX.";
            toast.error(msg, { id: tId, duration: 5000 });
        } finally {
            e.target.value = null; 
        }
    }

    // O servidor procura os pares: valor exato (data até 3 dias), soma de vários
    // lançamentos e valor aproximado (até 10%). Movimentos já conciliados são ignorados.
    async function handleRunAutoMatch() {
      if (!bankTransactions.length) return;

      const tId = toast.loading("Procurando correspondências...");
      try {
          const { data } = await api.post('/reconciliation/suggest', { movements: bankTransactions });
          const bankById = new Map(bankTransactions.map(b => [b.id, b]));
          const systemById = new Map(pendingTransactions.map(t => [t.id, t]));

          const matches = data.suggestions
              .map(s => ({
                  bankTx: bankById.get(s.bankId),
                  systemTxs: s.transactionIds.map(id => systemById.get(id)).filter(Boolean),
                  kind: s.kind,
                  difference: s.difference,
              }))
              .filter(m => m.bankTx && m.systemTxs.length > 0);

          const matchedBankIds = new Set(matches.map(m => m.bankTx.id));
          const alreadyDone = new Set(data.alreadyReconciled);

          setAutoMatches(prev => [...prev, ...matches]);
          setBankTransactions(bankTransactions.filter(b => !matchedBankIds.has(b.id) && !alreadyDone.has(b.id)));

          if (matches.length > 0) {
              toast.success(`Encontrei ${matches.length} correspondências!` + (alreadyDone.size ? ` ${alreadyDone.size} movimentos já estavam conciliados.` : ''), { id: tId });
          } else {
              toast.error("Nenhuma correspondência encontrada. Use a conciliação manual.", { id: tId });
          }
      } catch (error) {
          toast.error(error.response?.data?.error || "Falha ao procurar correspondências.", { id: tId });
      }
    }

    async function handleConfirmAutoMatches() {
      if(isSubmitting) return;
      setIsSubmitting(true);
      const tId = toast.loading(`Processando ${autoMatches.length} conciliações em lote...`);
      try {
          const results = await Promise.allSettled(autoMatches.map(m =>
              api.post('/reconciliation/confirm', {
                  bank: m.bankTx,
                  transactionIds: m.systemTxs.map(t => t.id),
                  allowDifference: m.kind === 'aproximada',
              })
          ));
          const failed = autoMatches.filter((_, i) => results[i].status === 'rejected');
          if (failed.length === 0) {
              toast.success("Conciliação concluída com sucesso!", { id: tId });
          } else {
              toast.error(`${failed.length} de ${autoMatches.length} não foram conciliadas. Confira e tente de novo.`, { id: tId, duration: 6000 });
          }
          setAutoMatches(failed);
          onChanged();
      } catch(err) {
          toast.error("Ocorreu um erro a processar o lote.", { id: tId });
      } finally { setIsSubmitting(false); }
    }

    async function handleConciliate() {
        if (!selectedBankTx || !selectedSystemTx) return toast.error("Selecione uma conta do banco e uma do sistema!");

        const tId = toast.loading("Conciliando valores...");
        try {
            // Manual: a pessoa escolheu o par, então aceita diferença de valor.
            await api.post('/reconciliation/confirm', {
                bank: selectedBankTx,
                transactionIds: [selectedSystemTx.id],
                allowDifference: true,
            });

            setBankTransactions(prev => prev.filter(t => t.id !== selectedBankTx.id));
            setSelectedBankTx(null);
            setSelectedSystemTx(null);

            onChanged();
            toast.success("Conta conciliada.", { id: tId });
        } catch (error) { toast.error(error.response?.data?.error || "Falha ao conciliar conta.", { id: tId }); }
    }

    // Tarifa, juros ou rendimento que só existe no banco: vira um lançamento já pago.
    async function handleCreateFromBank() {
        if (!selectedBankTx) return toast.error("Selecione um movimento do banco!");
        if (!window.confirm(`Lançar "${selectedBankTx.description}" (${formatCurrency(selectedBankTx.amount)}) como ${selectedBankTx.type === 'entrada' ? 'entrada' : 'despesa'} já paga?`)) return;

        const tId = toast.loading("Lançando...");
        try {
            await api.post('/reconciliation/from-bank', { bank: selectedBankTx });
            setBankTransactions(prev => prev.filter(t => t.id !== selectedBankTx.id));
            setSelectedBankTx(null);
            onChanged();
            toast.success("Lançamento criado a partir do extrato.", { id: tId });
        } catch (error) { toast.error(error.response?.data?.error || "Falha ao lançar.", { id: tId }); }
    }

    useEsc(isSubmitting ? null : onClose);

    return (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Conciliação bancária">
            <ModalContent style={{ maxWidth: 1000, background: 'var(--bg-f8fafc, #f8fafc)', padding: '32px 40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <div>
                        <h2 style={{ margin: '0 0 4px 0', color: 'var(--fg-1a202c, #1a202c)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <LinkIcon color="var(--fg-3182ce, #2563eb)" /> Conciliação Bancária OFX
                        </h2>
                        <p style={{ margin: 0, color: 'var(--fg-718096, #718096)', fontSize: 14 }}>Cruze o extrato do banco com as contas pendentes de todos os clientes.</p>
                    </div>
                    <button onClick={onClose} style={{ background: 'var(--bg-edf2f7, #edf2f7)', border: 'none', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Fechar</button>
                </div>

                {autoMatches.length > 0 && (
                  <div style={{ background: 'var(--bg-f0fff4, #f0fff4)', border: '1px solid var(--bd-c6f6d5, #c6f6d5)', padding: '16px 20px', borderRadius: 12, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                     <div>
                        <h4 style={{ color: 'var(--fg-22543d, #22543d)', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
                          <Wand2 size={20} color="var(--fg-38a169, #38a169)"/> Auto-Match Concluído!
                        </h4>
                        <p style={{ color: 'var(--fg-276749, #276749)', margin: 0, fontSize: 14 }}>
                          Encontrei <strong>{autoMatches.length}</strong> correspondências:{' '}
                          {autoMatches.filter(m => m.kind === 'identificada').length} pelo pagador,{' '}
                          {autoMatches.filter(m => m.kind === 'exata').length} exatas,{' '}
                          {autoMatches.filter(m => m.kind === 'soma').length} somando vários lançamentos,{' '}
                          {autoMatches.filter(m => m.kind === 'aproximada').length} com valor aproximado.
                        </p>
                        {autoMatches.some(m => m.kind === 'aproximada') && (
                          <p style={{ color: 'var(--fg-975a16, #975a16)', margin: '4px 0 0 0', fontSize: 12 }}>As aproximadas têm diferença de valor (até 10%). Confira antes de aprovar.</p>
                        )}
                     </div>
                     <button onClick={handleConfirmAutoMatches} disabled={isSubmitting} style={{ background: '#38a169', color: 'white', padding: '12px 24px', borderRadius: 8, border: 'none', fontWeight: 700, cursor: 'pointer', transition: '0.2s', boxShadow: '0 4px 10px rgba(56, 161, 105, 0.3)' }}>
                        {isSubmitting ? 'Aprovando...' : `Aprovar as ${autoMatches.length} em Lote`}
                     </button>
                  </div>
                )}

                {bankTransactions.length === 0 && autoMatches.length === 0 ? (
                    <div style={{ border: '2px dashed var(--bd-cbd5e0, #cbd5e0)', padding: '60px 20px', borderRadius: 12, textAlign: 'center', background: 'var(--bg-ffffff, white)', position: 'relative' }}>
                        <input type="file" onChange={handleOfxUpload} accept=".ofx" style={{ opacity: 0, position: 'absolute', top:0, left:0, width:'100%', height:'100%', cursor:'pointer' }} />
                        <UploadCloud size={48} color="var(--fg-3182ce, #2563eb)" style={{ marginBottom: 16 }} />
                        <h3 style={{ margin: '0 0 8px 0', color: 'var(--fg-2d3748, #2d3748)' }}>Arraste o arquivo .OFX do banco para aqui</h3>
                        <p style={{ margin: 0, color: 'var(--fg-a0aec0, #a0aec0)' }}>Ou clique para procurar no computador.</p>
                    </div>
                ) : (
                    <>
                      {bankTransactions.length > 0 && pendingTransactions.length > 0 && autoMatches.length === 0 && (
                        <button onClick={handleRunAutoMatch} style={{ width: '100%', marginBottom: 24, padding: 16, background: 'linear-gradient(90deg, #2563eb 0%, #805ad5 100%)', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 16, cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, boxShadow: '0 4px 15px rgba(128, 90, 213, 0.3)' }}>
                          <Wand2 size={20} /> Executar Robô de Auto-Match (Procurar Pares)
                        </button>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, height: '50vh' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-ffffff, white)', borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', overflow: 'hidden' }}>
                              <div style={{ padding: 16, background: 'var(--bg-edf2f7, #edf2f7)', borderBottom: '1px solid var(--bd-e2e8f0, #e2e8f0)', fontWeight: 700, color: 'var(--fg-2d3748, #2d3748)' }}>
                                Restantes no Banco ({bankTransactions.length})
                              </div>
                              <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                  {bankTransactions.map(bt => (
                                      <div key={bt.id} onClick={() => setSelectedBankTx(bt)} role="button" tabIndex={0} aria-pressed={selectedBankTx?.id === bt.id} onKeyDown={onActivate(() => setSelectedBankTx(bt))} style={{ padding: 16, borderRadius: 8, border: `2px solid ${selectedBankTx?.id === bt.id ? '#2563eb' : 'var(--bd-e2e8f0, #e2e8f0)'}`, background: selectedBankTx?.id === bt.id ? 'var(--bg-ebf8ff, #ebf8ff)' : 'var(--bg-ffffff, white)', cursor: 'pointer', transition: 'all 0.2s' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--fg-2d3748, #2d3748)' }}>{bt.description}</span>
                                            <span style={{ fontWeight: 700, color: bt.type === 'entrada' ? 'var(--fg-12a454, #12a454)' : 'var(--fg-e53e3e, #e53e3e)' }}>{bt.type === 'saida' && '- '}{formatCurrency(bt.amount)}</span>
                                          </div>
                                          <span style={{ fontSize: 12, color: 'var(--fg-a0aec0, #a0aec0)' }}>Data: {formatDateDisplay(bt.date)}</span>
                                      </div>
                                  ))}
                              </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-ffffff, white)', borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', overflow: 'hidden' }}>
                              <div style={{ padding: 16, background: 'var(--bg-fefcbf, #fefcbf)', borderBottom: '1px solid var(--bd-e2e8f0, #e2e8f0)', fontWeight: 700, color: 'var(--fg-975a16, #975a16)' }}>
                                Pendentes no BusinessFlow
                              </div>
                              <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                  {pendingTransactions.length === 0 ? (<div style={{ textAlign: 'center', padding: 40, color: 'var(--fg-a0aec0, #a0aec0)' }}>Nenhuma conta pendente para conciliar!</div>) : (
                                      pendingTransactions.map(pt => (
                                          <div key={pt.id} onClick={() => setSelectedSystemTx(pt)} role="button" tabIndex={0} aria-pressed={selectedSystemTx?.id === pt.id} onKeyDown={onActivate(() => setSelectedSystemTx(pt))} style={{ padding: 16, borderRadius: 8, border: `2px solid ${selectedSystemTx?.id === pt.id ? '#d69e2e' : 'var(--bd-e2e8f0, #e2e8f0)'}`, background: selectedSystemTx?.id === pt.id ? 'var(--bg-fffff0, #fffff0)' : 'var(--bg-ffffff, white)', cursor: 'pointer', transition: 'all 0.2s' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--fg-2d3748, #2d3748)' }}>{pt.title}</span>
                                                <span style={{ fontWeight: 700, color: (isIncomeType(pt.type)) ? 'var(--fg-12a454, #12a454)' : 'var(--fg-e53e3e, #e53e3e)' }}>{formatCurrency(pt.amount || pt.price)}</span>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: 12, color: 'var(--fg-a0aec0, #a0aec0)' }}>Vence: {formatDateDisplay(pt.date)}</span>
                                                {pt.client && <span style={{ fontSize: 11, background: 'var(--bg-edf2f7, #edf2f7)', padding: '2px 6px', borderRadius: 4, color: 'var(--fg-4a5568, #4a5568)' }}>{pt.client.fullName}</span>}
                                              </div>
                                          </div>
                                      ))
                                  )}
                              </div>
                          </div>

                          <div style={{ gridColumn: '1 / -1', background: 'var(--bg-ffffff, white)', padding: 20, borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                  <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 12, color: 'var(--fg-718096, #718096)', fontWeight: 600, }}>Selecionado (Banco)</div>
                                    <div style={{ fontSize: 18, fontWeight: 700, color: selectedBankTx ? (selectedBankTx.type === 'entrada' ? 'var(--fg-12a454, #12a454)' : 'var(--fg-e53e3e, #e53e3e)') : 'var(--fg-a0aec0, #a0aec0)' }}>{selectedBankTx ? formatCurrency(selectedBankTx.amount) : 'R$ 0,00'}</div>
                                  </div>
                                  <LinkIcon size={24} color="#cbd5e0" />
                                  <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 12, color: 'var(--fg-718096, #718096)', fontWeight: 600, }}>Selecionado (Sistema)</div>
                                    <div style={{ fontSize: 18, fontWeight: 700, color: selectedSystemTx ? ((isIncomeType(selectedSystemTx.type)) ? 'var(--fg-12a454, #12a454)' : 'var(--fg-e53e3e, #e53e3e)') : 'var(--fg-a0aec0, #a0aec0)' }}>{selectedSystemTx ? formatCurrency(selectedSystemTx.amount || selectedSystemTx.price) : 'R$ 0,00'}</div>
                                  </div>
                              </div>
                              <button onClick={handleCreateFromBank} disabled={!selectedBankTx} title="Para tarifas, juros e rendimentos que só existem no banco" style={{ background: 'var(--bg-ffffff, white)', color: selectedBankTx ? 'var(--fg-3182ce, #2563eb)' : 'var(--fg-a0aec0, #a0aec0)', border: `1px solid ${selectedBankTx ? '#2563eb' : 'var(--bd-cbd5e0, #cbd5e0)'}`, padding: '16px 24px', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: selectedBankTx ? 'pointer' : 'not-allowed' }}>
                                Lançar como tarifa / despesa
                              </button>
                              <button onClick={handleConciliate} disabled={!selectedBankTx || !selectedSystemTx} style={{ background: (!selectedBankTx || !selectedSystemTx) ? 'var(--bg-cbd5e0, #cbd5e0)' : '#2563eb', color: 'white', border: 'none', padding: '16px 32px', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: (!selectedBankTx || !selectedSystemTx) ? 'not-allowed' : 'pointer', transition: '0.2s', boxShadow: '0 4px 6px rgba(49, 130, 206, 0.2)' }}>
                                Conciliar Par Manualmente
                              </button>
                          </div>
                      </div>
                    </>
                )}
            </ModalContent>
        </ModalOverlay>
    );
}

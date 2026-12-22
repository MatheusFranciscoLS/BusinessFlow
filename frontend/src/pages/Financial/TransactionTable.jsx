import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, CreditCard, Edit, MoreHorizontal, Link as LinkIcon, Paperclip, Receipt, Repeat, Trash2, User } from 'lucide-react';
import { openProtectedFile } from '../../services/api';
import { TableContainer, Table, ActionButton } from './styles';
import { formatCurrency, formatDateDisplay, isIncomeType } from './format';
import StatusBadge from './StatusBadge';
import PixIcon from '@mui/icons-material/Pix';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

function openAttachment(transactionId, kind = '') {
    openProtectedFile(`/transactions/${transactionId}/file${kind}`).catch(() => toast.error('Não foi possível abrir o anexo.'));
}

export default function TransactionTable({ filteredTransactions, isClient, selectedIds, onToggle, onToggleAll, onPix, onPay, onUndoReconcile, onEdit, onDelete }) {
    const [openId, setOpenId] = useState(null); // no celular, a linha com todas as ações
    return (
                                <TableContainer>
                                    <Table>
        <thead>
          <tr>
            {/* 1. O Master Checkbox Inteligente */}
            {!isClient && (
              <th style={{ width: 40 }}>
                <input 
                  type="checkbox" 
                  onChange={onToggleAll} 
                  checked={selectedIds.length > 0 && selectedIds.length === filteredTransactions.filter(t => t.status !== 'PAGO').length} 
                  disabled={filteredTransactions.filter(t => t.status !== 'PAGO').length === 0}
                  title={filteredTransactions.filter(t => t.status !== 'PAGO').length === 0 ? "Todas as contas já estão pagas" : "Selecionar todas as pendentes"}
                  style={{ 
                    cursor: filteredTransactions.filter(t => t.status !== 'PAGO').length === 0 ? 'not-allowed' : 'pointer', 
                    width: 16, 
                    height: 16,
                    opacity: filteredTransactions.filter(t => t.status !== 'PAGO').length === 0 ? 0.4 : 1 
                  }} 
                />
              </th>
            )}

            {/* 2. As colunas originais que NÃO podem sumir! */}
            <th>Descrição / Conta</th>
            {!isClient && <th>Cliente Vinculado</th>}
            <th>Valor</th>
            <th>Categoria</th>
            <th>Data</th>
            <th>Situação</th>
            <th style={{ textAlign: 'right' }}>{isClient ? 'Pagamento' : 'Ações'}</th>
          </tr>
        </thead>

        <tbody>
            {filteredTransactions.map(t => {
                const amount = t.amount || t.price || 0;
                const isFirmIncome = isIncomeType(t.type);
                const displayAsIncome = isClient ? !isFirmIncome : isFirmIncome; 
                const isNotPaid = t.status !== 'PAGO'; 

                return (
                    <tr key={t.id} data-open={openId === t.id} style={{ opacity: isNotPaid ? 0.8 : 1, background: t.status === 'ATRASADO' ? 'var(--bg-fff5f5, #fff5f5)' : selectedIds.includes(t.id) ? 'var(--bg-ebf8ff, #ebf8ff)' : 'transparent', borderLeft: t.status === 'ATRASADO' ? '4px solid #c53030' : '4px solid transparent' }}>

                        {!isClient && (
                          <td className="col-checkbox">
                            {isNotPaid ? (
                              <input type="checkbox" aria-label={`Selecionar ${t.title || t.description}`} checked={selectedIds.includes(t.id)} onChange={() => onToggle(t.id)} style={{ cursor: 'pointer', width: 20, height: 20 }} />
                            ) : (
                              <input type="checkbox" aria-label="Sem seleção" disabled style={{ cursor: 'not-allowed', width: 20, height: 20, opacity: 0.3 }} />
                            )}
                          </td>
                        )}

                        <td className="col-desc">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {/* Retiramos aquele ícone repetitivo de Arrow para limpar a interface */}
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 700, color: 'var(--fg-2d3748, #2D3748)', fontSize: '15px' }}>{t.description || t.title}</span>
                                {t.paymentMethod && (
                                    <span style={{ fontSize: 12, color: 'var(--fg-718096, #5a6678)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                      <CreditCard size={12}/> {t.paymentMethod}
                                    </span>
                                )}
                            </div>
                          </div>
                        </td>

                        {!isClient && (
                            <td className={(t.description || t.title || '').includes(t.client?.fullName) ? 'col-client repeated' : 'col-client'}>
                                {t.client ? (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                                        <User size={14} color="var(--fg-a0aec0, #66748a)" /> {t.client.fullName}
                                    </span>
                                ) : (
                                    <span style={{ color: '#cbd5e0', fontStyle: 'italic' }}>Caixa Agência</span>
                                )}
                            </td>
                        )}

                        <td className="col-value">
                          <span style={{ color: displayAsIncome ? 'var(--fg-12a454, #0f7a3f)' : 'var(--fg-e52e4d, #e52e4d)', display: 'block', whiteSpace: 'nowrap' }}>
                            {!displayAsIncome && '- '} {formatCurrency(amount)}
                          </span>
                        </td>

                        <td className="col-category">
                          <span style={{ background: 'var(--bg-edf2f7, #EDF2F7)', color: 'var(--fg-4a5568, #4A5568)', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', }}>
                            {t.category || 'GERAL'}
                          </span>
                        </td>

                        <td className="col-date">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            Vence a {formatDateDisplay(t.date)}
                            {(t.installments > 1 || t.title?.includes('(Mês') || t.description?.includes('(Mês')) && (
                              <span title="Lançamento Recorrente"><Repeat size={14} color="var(--fg-3182ce, #2563eb)" /></span>
                            )}
                          </div>
                        </td>

                        <td className="col-status"><StatusBadge status={t.status || 'PAGO'} /></td>

                        <td className="col-actions">
                            {isClient ? (
                                (isNotPaid && !displayAsIncome) ? (
                                    <ActionButton onClick={() => onPix(t)} style={{ background: '#27774b', color: 'white', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                                        <PixIcon style={{ fontSize: 16 }} /> Pagar via PIX
                                    </ActionButton>
                                ) : (
                                    t.fileUrl ? (
                                      <button onClick={() => openAttachment(t.id)} style={{ background: 'var(--bg-ebf8ff, #ebf8ff)', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: 'var(--fg-3182ce, #2563eb)', display: 'inline-flex', alignItems: 'center' }}>
                                        <Paperclip size={18} /> Ver Documento
                                      </button>
                                    ) : <span style={{ color: 'var(--fg-a0aec0, #66748a)', fontSize: 12 }}>-</span>
                                )
                            ) : (
                                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, minWidth: 110 }}>
                                    {isNotPaid && displayAsIncome && (
                                        <ActionButton onClick={() => onPix(t)} color="var(--fg-38a169, #27774b)" title="Pix copia e cola" className="secondary"><PixIcon style={{ fontSize: 18 }} /><span className="label">Pix</span></ActionButton>
                                    )}
                                    {isNotPaid && t.client && (
                                        <ActionButton onClick={() => window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`Olá ${t.client.fullName.split(' ')[0]}...`)}`, '_blank')} color="var(--fg-25d366, #25D366)" title="Cobrar WhatsApp" style={{ background: 'var(--bg-f0fff4, #f0fff4)', border: '1px solid var(--bd-9ae6b4, #9ae6b4)' }}>
                                            <WhatsAppIcon style={{ fontSize: 18 }} /><span className="label">Cobrar</span>
                                        </ActionButton>
                                    )}

                                    {isNotPaid && <ActionButton onClick={() => onPay(t)} color="var(--fg-12a454, #0f7a3f)" title="Baixa Manual"><CheckCircle size={18} /><span className="label">{displayAsIncome ? 'Receber' : 'Pagar'}</span></ActionButton>}
                                    {t.fileUrl && <ActionButton onClick={() => openAttachment(t.id)} color="var(--fg-805ad5, #805ad5)" title="Anexo" className="secondary"><Paperclip size={18} /><span className="label">Anexo</span></ActionButton>}
                                    {t.receiptUrl && <ActionButton onClick={() => openAttachment(t.id, '?kind=receipt')} color="var(--fg-2b6cb0, #2b6cb0)" title="Comprovante do cliente" className="secondary"><Receipt size={18} /><span className="label">Comprovante</span></ActionButton>}
                                    {t.reconciledAt && <ActionButton onClick={() => onUndoReconcile(t.id)} color="var(--fg-dd6b20, #b34d0e)" title="Desfazer conciliação com o banco" className="secondary"><LinkIcon size={18} /><span className="label">Desfazer</span></ActionButton>}
                                    <ActionButton onClick={() => onEdit(t)} color="var(--fg-3182ce, #2563eb)" title="Editar" className={isNotPaid ? 'secondary' : ''}><Edit size={18} /><span className="label">Editar</span></ActionButton>
                                    {(isNotPaid || t.fileUrl || t.receiptUrl || t.reconciledAt) && (
                                        <ActionButton type="button" className="more" onClick={() => setOpenId(openId === t.id ? null : t.id)} title="Mais ações" aria-label="Mais ações" aria-expanded={openId === t.id}><MoreHorizontal size={18} /></ActionButton>
                                    )}
                                    {isNotPaid && <ActionButton onClick={() => onDelete(t.id)} color="var(--fg-e53e3e, #c53030)" title="Excluir" className="secondary"><Trash2 size={18} /><span className="label">Excluir</span></ActionButton>}
                                </div>
                            )}
                        </td>
                    </tr>
                );
            })}
        </tbody>
                                    </Table>
                                </TableContainer>
    );
}

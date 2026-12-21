import React from 'react';
import toast from 'react-hot-toast';
import { CheckCircle, CreditCard, Edit, Link as LinkIcon, MessageCircle, Paperclip, QrCode, Receipt, Repeat, Trash2, User } from 'lucide-react';
import { openProtectedFile } from '../../services/api';
import { TableContainer, Table, ActionButton } from './styles';
import { formatCurrency, formatDateDisplay, isIncomeType } from './format';
import StatusBadge from './StatusBadge';

function openAttachment(transactionId, kind = '') {
    openProtectedFile(`/transactions/${transactionId}/file${kind}`).catch(() => toast.error('Não foi possível abrir o anexo.'));
}

export default function TransactionTable({ filteredTransactions, isClient, selectedIds, onToggle, onToggleAll, onPix, onPay, onUndoReconcile, onEdit, onDelete }) {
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
                    <tr key={t.id} style={{ opacity: isNotPaid ? 0.8 : 1, background: t.status === 'ATRASADO' ? '#fff5f5' : selectedIds.includes(t.id) ? '#ebf8ff' : 'transparent', borderLeft: t.status === 'ATRASADO' ? '4px solid #e53e3e' : '4px solid transparent' }}>

                        {!isClient && (
                          <td className="col-checkbox">
                            {isNotPaid ? (
                              <input type="checkbox" checked={selectedIds.includes(t.id)} onChange={() => onToggle(t.id)} style={{ cursor: 'pointer', width: 20, height: 20 }} />
                            ) : (
                              <input type="checkbox" disabled style={{ cursor: 'not-allowed', width: 20, height: 20, opacity: 0.3 }} />
                            )}
                          </td>
                        )}

                        <td className="col-desc">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {/* Retiramos aquele ícone repetitivo de Arrow para limpar a interface */}
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 700, color: '#2D3748', fontSize: '15px' }}>{t.description || t.title}</span>
                                {t.paymentMethod && (
                                    <span style={{ fontSize: 12, color: '#718096', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                                      <CreditCard size={12}/> {t.paymentMethod}
                                    </span>
                                )}
                            </div>
                          </div>
                        </td>

                        {!isClient && (
                            <td className="col-client">
                                {t.client ? (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                                        <User size={14} color="#a0aec0" /> {t.client.fullName}
                                    </span>
                                ) : (
                                    <span style={{ color: '#cbd5e0', fontStyle: 'italic' }}>Caixa Agência</span>
                                )}
                            </td>
                        )}

                        <td className="col-value">
                          <span style={{ color: displayAsIncome ? '#12a454' : '#e52e4d', display: 'block' }}>
                            {!displayAsIncome && '- '} {formatCurrency(amount)}
                          </span>
                        </td>

                        <td className="col-category">
                          <span style={{ background: '#EDF2F7', color: '#4A5568', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase' }}>
                            {t.category || 'GERAL'}
                          </span>
                        </td>

                        <td className="col-date">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            Vence a {formatDateDisplay(t.date)}
                            {(t.installments > 1 || t.title?.includes('(Mês') || t.description?.includes('(Mês')) && (
                              <span title="Lançamento Recorrente"><Repeat size={14} color="#3182ce" /></span>
                            )}
                          </div>
                        </td>

                        <td className="col-status"><StatusBadge status={t.status || 'PAGO'} /></td>

                        <td className="col-actions">
                            {isClient ? (
                                (isNotPaid && !displayAsIncome) ? (
                                    <ActionButton onClick={() => onPix(t)} style={{ background: '#38a169', color: 'white', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                                        <QrCode size={16} /> Pagar via PIX
                                    </ActionButton>
                                ) : (
                                    t.fileUrl ? (
                                      <button onClick={() => openAttachment(t.id)} style={{ background: '#ebf8ff', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#3182ce', display: 'inline-flex', alignItems: 'center' }}>
                                        <Paperclip size={18} /> Ver Documento
                                      </button>
                                    ) : <span style={{ color: '#a0aec0', fontSize: 12 }}>-</span>
                                )
                            ) : (
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 /* Aumentámos o gap para segurança dos dedos */ }}>
                                    {isNotPaid && displayAsIncome && (
                                        <ActionButton onClick={() => onPix(t)} color="#38a169" title="Pix copia e cola"><QrCode size={18} /></ActionButton>
                                    )}
                                    {isNotPaid && t.client && (
                                        <ActionButton onClick={() => window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`Olá ${t.client.fullName.split(' ')[0]}...`)}`, '_blank')} color="#25D366" title="Cobrar WhatsApp" style={{ background: '#f0fff4', border: '1px solid #9ae6b4' }}>
                                            <MessageCircle size={18} />
                                        </ActionButton>
                                    )}

                                    {isNotPaid && <ActionButton onClick={() => onPay(t)} color="#12a454" title="Baixa Manual"><CheckCircle size={18} /></ActionButton>}
                                    {t.fileUrl && <ActionButton onClick={() => openAttachment(t.id)} color="#805ad5" title="Anexo"><Paperclip size={18} /></ActionButton>}
                                    {t.receiptUrl && <ActionButton onClick={() => openAttachment(t.id, '?kind=receipt')} color="#2b6cb0" title="Comprovante do cliente"><Receipt size={18} /></ActionButton>}
                                    {t.reconciledAt && <ActionButton onClick={() => onUndoReconcile(t.id)} color="#dd6b20" title="Desfazer conciliação com o banco"><LinkIcon size={18} /></ActionButton>}
                                    <ActionButton onClick={() => onEdit(t)} color="#3182ce" title="Editar"><Edit size={18} /></ActionButton>
                                    {isNotPaid && <ActionButton onClick={() => onDelete(t.id)} color="#e53e3e" title="Excluir"><Trash2 size={18} /></ActionButton>}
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

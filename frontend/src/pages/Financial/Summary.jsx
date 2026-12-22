import React from 'react';
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, CheckCircle, Clock, DollarSign } from 'lucide-react';
import { SummaryContainer, SummaryCard } from './styles';
import { formatCurrency } from './format';

export default function Summary({ filteredSummary, isClient, hasRows }) {
    return (
        <>
            <SummaryContainer>
                                    {isClient ? (
                                        /* 🔥 OS CARTÕES EXCLUSIVOS PARA O CLIENTE (Painel de Dívidas) */
                                        <>
                                            <SummaryCard>
                                                <header><span>A Pagar (Pendentes)</span><Clock size={24} color="var(--fg-d69e2e, #d69e2e)" /></header>
                                                <strong style={{ color: 'var(--fg-d69e2e, #d69e2e)' }}>{formatCurrency(filteredSummary.clientPendente)}</strong>
                                            </SummaryCard>
                                            <SummaryCard>
                                                <header><span>Em Atraso</span><AlertTriangle size={24} color="var(--fg-e53e3e, #e53e3e)" /></header>
                                                <strong style={{ color: 'var(--fg-e53e3e, #e53e3e)' }}>{formatCurrency(filteredSummary.clientAtrasado)}</strong>
                                            </SummaryCard>
                                            <SummaryCard>
                                                <header><span>Total Pago (Realizado)</span><CheckCircle size={24} color="var(--fg-48bb78, #48bb78)" /></header>
                                                <strong>{formatCurrency(filteredSummary.clientPago)}</strong>
                                            </SummaryCard>
                                        </>
                                    ) : (
                                        /* OS CARTÕES DE FLUXO DE CAIXA PARA O ESCRITÓRIO */
                                        <>
                                            <SummaryCard>
                                                <header><span>Entradas (Realizado)</span><ArrowUpCircle size={24} color="var(--fg-12a454, #12a454)" /></header>
                                                <strong style={{ color: 'var(--fg-12a454, #12a454)' }}>{formatCurrency(filteredSummary.entradas)}</strong>
                                            </SummaryCard>
                                            <SummaryCard>
                                                <header><span>Saídas (Realizado)</span><ArrowDownCircle size={24} color="var(--fg-e52e4d, #e52e4d)" /></header>
                                                <strong style={{ color: 'var(--fg-e52e4d, #e52e4d)' }}>{formatCurrency(filteredSummary.saidas)}</strong>
                                            </SummaryCard>
                                            <SummaryCard>
                                                <header><span>Saldo Disponível</span><DollarSign size={24} color="var(--fg-64748b, #64748b)" /></header>
                                                <strong>{formatCurrency(filteredSummary.total)}</strong>
                                            </SummaryCard>
                                        </>
                                    )}
                                </SummaryContainer>

            {/* 🔥 MINI-GRÁFICO DE FLUXO DE CAIXA (DESIGN PREMIUM) */}
                                {hasRows && filteredSummary.entradas + filteredSummary.saidas > 0 && (
                                    <div style={{ background: 'var(--bg-ffffff, white)', padding: '18px 20px', borderRadius: 12, border: '1px solid var(--bd-e2e8f0, #e2e8f0)', marginBottom: 16 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                                            <span style={{ fontWeight: 700, color: 'var(--fg-2d3748, #2d3748)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                                Fluxo de Caixa (Visão do Período)
                                            </span>
                                            <span style={{ fontSize: 13, color: 'var(--fg-718096, #718096)', fontWeight: 600, background: 'var(--bg-f7fafc, #f7fafc)', padding: '4px 12px', borderRadius: 12 }}>
                                                Volume: {formatCurrency(filteredSummary.entradas + filteredSummary.saidas)}
                                            </span>
                                        </div>

                                        {/* Barra de Progresso Slim e Arredondada */}
                                        <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', gap: 4, background: 'var(--bg-edf2f7, #edf2f7)' }}>
                                            <div 
                                              style={{ width: `${(filteredSummary.entradas + filteredSummary.saidas) === 0 ? 50 : (filteredSummary.entradas / (filteredSummary.entradas + filteredSummary.saidas)) * 100}%`, background: '#48bb78', transition: 'width 0.8s ease', borderRadius: '6px 0 0 6px' }} 
                                              title="Proporção de Entradas" 
                                            />
                                            <div 
                                              style={{ width: `${(filteredSummary.entradas + filteredSummary.saidas) === 0 ? 50 : (filteredSummary.saidas / (filteredSummary.entradas + filteredSummary.saidas)) * 100}%`, background: '#f56565', transition: 'width 0.8s ease', borderRadius: '0 6px 6px 0' }} 
                                              title="Proporção de Saídas" 
                                            />
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12, fontWeight: 700 }}>
                                            <span style={{ color: 'var(--fg-38a169, #38a169)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                              <div style={{width: 8, height: 8, borderRadius: 4, background: '#48bb78'}}></div>
                                              {((filteredSummary.entradas + filteredSummary.saidas) === 0 ? 0 : Math.round((filteredSummary.entradas / (filteredSummary.entradas + filteredSummary.saidas)) * 100))}% Receitas
                                            </span>
                                            <span style={{ color: 'var(--fg-e53e3e, #e53e3e)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                              <div style={{width: 8, height: 8, borderRadius: 4, background: '#f56565'}}></div>
                                              {((filteredSummary.entradas + filteredSummary.saidas) === 0 ? 0 : Math.round((filteredSummary.saidas / (filteredSummary.entradas + filteredSummary.saidas)) * 100))}% Despesas
                                            </span>
                                        </div>
                                    </div>
                                )}
        </>
    );
}

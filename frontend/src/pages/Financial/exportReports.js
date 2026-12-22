import { loadPdf } from '../../utils/pdf';
import toast from 'react-hot-toast';
import { downloadCsv } from '../../utils/csv';
import { MONTHS_BR, formatCurrency, formatDateDisplay, isIncomeType } from './format';

export async function exportPDF({ transactions, filteredTransactions, filteredSummary, user, isClient, selectedCompany, clientFilter, clients, showAllTime, currentMonth, currentYear }) {
    if (!transactions) return;
    const pdf = await loadPdf();
    if (!pdf) return;
    const { jsPDF, autoTable } = pdf;
    const doc = new jsPDF();
    const primaryColor = [49, 130, 206];
    const darkColor = [26, 32, 44];
    const brandingName = user?.agencyName || user?.name || "Consultoria Financeira";

    doc.setFillColor(...darkColor); doc.rect(0, 0, 210, 42, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(22); doc.setFont("helvetica", "bold");
    doc.text(brandingName, 14, 20); 

    doc.setFontSize(11); doc.setFont("helvetica", "normal");

    let clientName = isClient ? user.name : (selectedCompany?.name || 'Visão Geral (Escritório)');
    if (!isClient && clientFilter && clients && clientFilter !== "INTERNO" && clientFilter !== "CLIENTES") {
       const c = clients.find(cl => cl.id === clientFilter);
       if (c) clientName = c.fullName;
    } else if (clientFilter === "CLIENTES") {
       clientName = "Consolidado de Clientes";
    } else if (clientFilter === "INTERNO") {
       clientName = "Caixa Interno da Agência";
    }

    doc.text(`Relatório de Lançamentos: ${clientName}`, 14, 28);
    const reportPeriod = showAllTime ? "Todo o Histórico" : `${MONTHS_BR[currentMonth - 1]} de ${currentYear}`;
    doc.text(`Período analisado: ${reportPeriod}`, 14, 34);

    doc.setTextColor(...darkColor); doc.setFontSize(14); doc.setFont("helvetica", "bold");
    doc.text("Resumo do Caixa (Realizado)", 14, 55);

    doc.setFontSize(11); doc.setFont("helvetica", "normal");
    doc.text(`Entradas Totais: ${formatCurrency(filteredSummary.entradas)}`, 14, 63);
    doc.text(`Saídas Totais: ${formatCurrency(filteredSummary.saidas)}`, 80, 63);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...(filteredSummary.total >= 0 ? [18, 164, 84] : [229, 46, 77]));
    doc.text(`Saldo Líquido: ${formatCurrency(filteredSummary.total)}`, 145, 63);

    doc.setDrawColor(226, 232, 240); doc.line(14, 68, 196, 68);

    const tableRows = filteredTransactions.map(t => {
        const amount = t.amount || t.price || 0;
        const isIncome = isIncomeType(t.type);
        const clientInfo = isClient ? '-' : (t.client ? t.client.fullName : 'Geral');
        return [
            formatDateDisplay(t.date), 
            t.title || t.description, 
            clientInfo, 
            t.category || 'Geral', 
            `${isIncome ? '+' : '-'} ${formatCurrency(amount)}`,
            t.status || 'PAGO' 
        ];
    });

    autoTable(doc, { 
        head: [["Data", "Descrição", "Cliente", "Categoria", "Valor", "Situação"]], 
        body: tableRows, 
        startY: 75, theme: 'grid', 
        headStyles: { fillColor: primaryColor, fontSize: 10 },
        styles: { fontSize: 9, textColor: [74, 85, 104] },
        alternateRowStyles: { fillColor: [247, 250, 252] }
    });

    const pageCount = doc.internal.getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i); doc.setFontSize(8); doc.setTextColor(160, 174, 192); doc.text(`Gerado por ${brandingName} em ${new Date().toLocaleString('pt-BR')}`, 14, 290);
    }
    doc.save(`Extrato_${clientName.replace(/\s/g, '_')}.pdf`); 
    toast.success("PDF exportado com sucesso!");
}

export function exportCSV({ transactions, filteredTransactions, isClient }) {
    if (!transactions || transactions.length === 0) return toast.error("Sem dados para exportar.");

    const rows = filteredTransactions.map(t => [
        new Date(t.date).toLocaleDateString('pt-BR'),
        t.title || t.description,
        isClient ? 'Cliente' : (t.client ? t.client.fullName : 'Caixa Interno'),
        t.category || 'Geral',
        Number(t.amount || t.price || 0),
        isIncomeType(t.type) ? 'Entrada' : 'Saida',
        t.status || 'PAGO',
    ]);

    downloadCsv('Relatorio_Financeiro.csv', [['Data', 'Descricao', 'Cliente', 'Categoria', 'Valor', 'Tipo', 'Situacao'], ...rows]);
    toast.success("Excel (CSV) gerado com sucesso!");
}

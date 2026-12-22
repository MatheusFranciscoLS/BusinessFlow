import toast from 'react-hot-toast';

// O gerador de PDF é pesado: só baixa quando alguém pede um PDF.
export async function loadPdf() {
  try {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    return { jsPDF, autoTable };
  } catch {
    toast.error('Não foi possível gerar o PDF. Tente de novo.');
    return null;
  }
}

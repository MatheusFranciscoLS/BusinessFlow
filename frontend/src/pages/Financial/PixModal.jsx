import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { UploadCloud } from 'lucide-react';
import PixIcon from '@mui/icons-material/Pix';
import api from '../../services/api';
import PixPayment from '../../components/PixPayment';
import { ModalOverlay, ModalContent } from './styles';
import { formatCurrency } from './format';
import { useEsc } from '../../utils/useEsc';

export default function PixModal({ transaction, isClient, onClose, onSent }) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    // O cliente envia o comprovante de pagamento.
    async function handleUpload(e) {
        const uploadedFile = e.target.files[0];
        if (!uploadedFile) return;
        if (uploadedFile.size > 5242880) return toast.error("O comprovante é muito pesado! (Máx: 5MB)");

        setIsSubmitting(true);
        const toastId = toast.loading('Enviando comprovante...');
        try {
            const formData = new FormData();
            formData.append('file', uploadedFile);

            // O servidor decide o resto: o cliente só anexa o comprovante e a cobrança vai para "Em análise".
            formData.append('transactionId', transaction.id);
            await api.post('/portal/receipts', formData);

            toast.success("Comprovante enviado! O escritório irá analisar.", { id: toastId });
            onClose();
            onSent();
        } catch {
            toast.error("Erro ao enviar comprovante.", { id: toastId });
        } finally {
            setIsSubmitting(false);
        }
    }

    useEsc(isSubmitting ? null : onClose);

    return (
        <ModalOverlay role="dialog" aria-modal="true" aria-label="Pagamento por Pix">
          <ModalContent style={{ textAlign: 'center', maxWidth: 400 }}>
            <div style={{ background: 'var(--bg-f0fff4, #f0fff4)', color: 'var(--fg-22543d, #22543d)', padding: 16, borderRadius: 12, marginBottom: 24, display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <PixIcon style={{ fontSize: 24 }} /> Pagamento Rápido via PIX
            </div>
            <p style={{ color: 'var(--fg-718096, #5a6678)', marginBottom: 16, fontSize: 14 }}>Pague <strong>{transaction.title || transaction.description}</strong> copiando o código abaixo e colando no app do seu banco (Pix copia e cola), ou escaneie o QR de outro aparelho.</p>

            <h3 style={{ fontSize: 28, color: 'var(--fg-2d3748, #2d3748)', margin: '0 0 16px', fontWeight: 700 }}>{formatCurrency(transaction.amount || transaction.price)}</h3>
            <div style={{ marginBottom: 24 }}><PixPayment transactionId={transaction.id} /></div>
            {/* CAIXA DE UPLOAD DO COMPROVANTE PARA A DONA ANA */}
            {isClient && (
            <div style={{ padding: '16px', background: 'var(--bg-f7fafc, #f7fafc)', borderRadius: '12px', border: '1px dashed var(--bd-cbd5e0, #cbd5e0)', marginBottom: 24, textAlign: 'left' }}>
              <p style={{ margin: '0 0 12px 0', fontSize: 13, color: 'var(--fg-4a5568, #4a5568)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <UploadCloud size={16} color="var(--fg-3182ce, #2563eb)"/> Já pagou? Envie o comprovante:
              </p>
              <input 
                type="file" 
                onChange={handleUpload} 
                accept="image/*,application/pdf" 
                disabled={isSubmitting} 
                style={{ width: '100%', fontSize: 12, cursor: isSubmitting ? 'not-allowed' : 'pointer' }} 
              />
            </div>
            )}
            <button onClick={onClose} style={{ background: 'var(--bg-edf2f7, #edf2f7)', color: 'var(--fg-4a5568, #4a5568)', padding: '14px 24px', borderRadius: 12, border: 'none', fontWeight: 700, cursor: 'pointer', width: '100%', transition: '0.2s' }}>
              Fechar Janela
            </button>
          </ModalContent>
        </ModalOverlay>
    );
}

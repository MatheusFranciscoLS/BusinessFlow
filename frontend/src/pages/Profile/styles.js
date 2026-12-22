import styled, { keyframes } from "styled-components";

export const fadeIn = keyframes`from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); }`;

export const Container = styled.div`
  width: 100%;
  padding-bottom: 60px;
  animation: ${fadeIn} 0.4s ease;
`;

export const ProfileCard = styled.div`
  background: var(--bg-ffffff, white);
  border-radius: 12px;
  border: 1px solid var(--bd-edf2f7, #edf2f7);
  padding: 20px;
  @media (max-width: 768px) {
    padding: 20px; /* 🔥 MOBILE: Menos espaçamento lateral */
  }
`;

export const AvatarSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 32px;
  @media (max-width: 768px) {
    padding: 20px;
    gap: 16px;
    text-align: center;
  }
  .avatar-container {
    width: 120px;
    height: 120px;
  }
  @media (max-width: 768px) {
    gap: 14px;
    padding: 16px;
    .avatar-container {
      width: 72px;
      height: 72px;
    }
  }
`;

export const FormGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

/* 🔥 MÁGICA 1: O nosso empilhador de formulários inteligente */
export const FormRow = styled.div`
  display: grid;
  grid-template-columns: ${(props) => props.$columns || "1fr 1fr"};
  gap: ${(props) => props.$gap || "16px"};

  @media (max-width: 768px) {
    grid-template-columns: 1fr; /* Empilha os campos um por cima do outro no mobile */
  }
`;

export const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;

  label {
    font-size: 13px;
    font-weight: 700;
    color: var(--fg-4a5568, #4a5568);
  }

  input {
    padding: 12px;
    border-radius: 8px;
    border: 1px solid var(--bd-e2e8f0, #e2e8f0);
    font-size: 14px;
    outline: none;
    transition: 0.2s;
    width: 100%;
    &:focus {
      border-color: #2563eb;
    }
    &:disabled {
      background: var(--bg-f7fafc, #f7fafc);
      cursor: not-allowed;
      color: var(--fg-a0aec0, #a0aec0);
    }
  }
`;

export const ActionButton = styled.button`
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s;
  &:hover {
    background: #1d4ed8;
  }

  @media (max-width: 768px) {
    width: 100%; /* 🔥 MOBILE: Botões de gravação esticam à largura total */
  }
`;

export const SectionTitle = styled.h2`
  font-size: 17px;
  font-weight: 700;
  color: var(--fg-1a202c, #1a202c);
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const CompanyList = styled.div`
  display: grid;
  /* 🔥 MÁGICA 2: Reduzido de 320px para 280px para caber nos ecrãs mais estreitos! */
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
`;

export const CompanyItem = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px;
  background: var(--bg-ffffff, white);
  border-radius: 12px;
  border: 1px solid var(--bd-edf2f7, #edf2f7);
  transition: all 0.2s;
  &:hover {
    border-color: var(--bd-cbd5e0, #cbd5e0);
  }
`;

export const AddButton = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  min-height: 180px;
  background: var(--bg-f8fafc, #f8fafc);
  border: 2px dashed var(--bd-cbd5e0, #cbd5e0);
  border-radius: 12px;
  color: var(--fg-4a5568, #4a5568);
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s;
  font-size: 16px;
  &:hover {
    border-color: #2563eb;
    color: var(--fg-3182ce, #2563eb);
    background: var(--bg-ebf8ff, #ebf8ff);
  }
`;

export const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(2px);
`;

export const ModalContent = styled.div`
  background: var(--bg-ffffff, white);
  padding: 32px;
  border-radius: 12px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  &::-webkit-scrollbar {
    width: 8px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: var(--bg-cbd5e0, #cbd5e0);
    border-radius: 4px;
  }

  /* 🔥 MÁGICA 3: Reduz muito o padding interno do Modal para não esmagar conteúdo no Mobile */
  @media (max-width: 768px) {
    padding: 24px 20px !important;
  }
`;

export const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  @media (max-width: 768px) {
    flex-direction: column-reverse; /* 🔥 MOBILE: Botão salvar fica em cima, cancelar em baixo */
  }
  button {
    padding: 12px 24px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: 0.2s;
    @media (max-width: 768px) {
      width: 100%;
    }
  }
  .cancel {
    background: var(--bg-edf2f7, #edf2f7);
    color: var(--fg-4a5568, #4a5568);
    &:hover {
      background: var(--bg-e2e8f0, #e2e8f0);
    }
  }
  .save {
    background: #2563eb;
    color: white;
    &:hover {
      background: #1d4ed8;
    }
  }
`;

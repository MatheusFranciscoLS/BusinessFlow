import styled, { keyframes } from "styled-components";

const fadeIn = keyframes`from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); }`;

export const Toolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
`;

export const SearchBar = styled.div`
  display: flex;
  align-items: center;
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.sizes.borderRadius};
  padding: 0 16px;
  flex: 1;
  min-width: 280px;
  height: 44px;
  transition: all 0.2s;
  &:focus-within {
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(49, 130, 206, 0.1);
  }
  input {
    border: none;
    outline: none;
    padding: 12px;
    width: 100%;
    font-size: 14px;
    background: transparent;
    color: ${(props) => props.theme.colors.text};
  }
`;

export const Grid = styled.div`
  /* 🔥 MOBILE: Diminuído para 280px para nunca vazar nos iPhones menores! */
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  @media (max-width: 768px) {
    gap: 12px;
  }
`;

export const Card = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border-radius: 12px;
  border: 1px solid ${(props) => props.theme.colors.border};
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .client-name {
    font-size: 17px;
    font-weight: 700;
    color: ${(props) => props.theme.colors.text};
    margin-bottom: 4px;
  }
  .client-doc {
    font-size: 13px;
    color: ${(props) => props.theme.colors.textSecondary};
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .card-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-top: 1px solid ${(props) => props.theme.colors.border};
    padding-top: 16px;
  }
  .info-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: ${(props) => props.theme.colors.text};
    overflow-wrap: anywhere;
    svg {
      flex-shrink: 0;
    }
  }

  .card-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: auto;
    border-top: 1px solid ${(props) => props.theme.colors.border};
    padding-top: 16px;
  }

  .client-name {
    display: block;
    background: none;
    border: 0;
    padding: 0;
    text-align: left;
    font-family: inherit;
    svg {
      display: none;
    }
  }
  .contact.whatsapp {
    padding: 6px 14px 6px 10px;
    border-radius: 999px;
    background: var(--bg-f0fff4, #f0fff4);
    border: 1px solid var(--bd-9ae6b4, #9ae6b4);
    transition: box-shadow 0.2s;
    &:hover {
      text-decoration: none;
      box-shadow: 0 2px 8px rgba(37, 211, 102, 0.3);
    }
  }
  .contact {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    color: inherit;
    font-weight: 600;
    text-decoration: none;
    &:hover {
      text-decoration: underline;
    }
  }

  /* No celular o cartão começa curto; tocar nele mostra o resto. */
  @media (max-width: 768px) {
    padding: 14px 16px;
    gap: 10px;
    .card-body {
      gap: 8px;
      padding-top: 10px;
    }
    cursor: pointer;
    .client-name svg {
      display: inline;
      vertical-align: middle;
    }
    &[data-open='true'] .client-name svg {
      transform: rotate(180deg);
    }
    .contact:not(.whatsapp) {
      padding: 6px 0;
    }
    .card-footer {
      padding-top: 10px;
      button {
        flex: 1;
        justify-content: center;
      }
    }
    &[data-open='false'] .extra,
    &[data-open='false'] .card-footer {
      display: none;
    }
  }
`;

export const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(10, 15, 30, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(4px);
`;

export const ModalContent = styled.div`
  background: ${(props) => props.theme.colors.surface};
  padding: 32px;
  border-radius: 12px;
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  animation: ${fadeIn} 0.3s ease;
  &::-webkit-scrollbar {
    width: 8px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: var(--bg-cbd5e0, #cbd5e0);
    border-radius: 4px;
  }
  @media (max-width: 768px) {
    padding: 24px 20px;
  }
`;

/* 🔥 A GRELHA INTELIGENTE QUE EMPILHA NO MOBILE */
export const FormRow = styled.div`
  display: grid;
  grid-template-columns: ${(props) => props.$columns || "1fr 1fr"};
  gap: 16px;
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

export const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
  label {
    font-size: 13px;
    font-weight: 700;
    color: ${(props) => props.theme.colors.textSecondary};
  }
  input,
  select {
    padding: 12px;
    border-radius: 8px;
    border: 1px solid ${(props) => props.theme.colors.border};
    font-size: 15px;
    outline: none;
    transition: 0.2s;
    &:focus {
      border-color: ${(props) => props.theme.colors.primary};
      box-shadow: 0 0 0 3px rgba(49, 130, 206, 0.1);
    }
  }
`;

export const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 32px;
  button {
    padding: 12px 24px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: 0.2s;
  }
  .cancel {
    background: ${(props) => props.theme.colors.background};
    color: ${(props) => props.theme.colors.textSecondary};
    &:hover {
      background: ${(props) => props.theme.colors.border};
    }
  }
  .save {
    background: ${(props) => props.theme.colors.primary};
    color: white;
    &:hover {
      background: ${(props) => props.theme.colors.primaryHover};
    }
  }

  @media (max-width: 768px) {
    flex-direction: column-reverse;
    button {
      width: 100%;
    }
  }
`;

export const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 22px;

  /* No celular os três totais cabem em uma linha. */
  @media (max-width: 768px) {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 14px;
  }
`;

export const SummaryCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid
    ${(props) => (props.$danger ? "var(--bd-fecaca, #fecaca)" : props.theme.colors.border)};
  border-radius: 12px;
  padding: 18px 16px;
  position: relative;

  .icon {
    position: absolute;
    top: 16px;
    right: 16px;
    display: flex;
    color: ${(props) =>
      props.$danger ? props.theme.colors.danger : "var(--fg-64748b, #64748b)"};
  }
  .label {
    font-size: 14px;
    color: var(--fg-64748b, #64748b);
    padding-right: 30px;
  }
  .value {
    margin-top: 6px;
    font-size: 24px;
    font-weight: 700;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    color: ${(props) =>
      props.$danger ? props.theme.colors.danger : "var(--fg-0f172a, #0f172a)"};
  }

  /* No celular: sem ícone e com letra menor, para os três caberem lado a lado. */
  @media (max-width: 768px) {
    padding: 10px 6px;
    min-width: 0;
    .icon {
      display: none;
    }
    .label {
      font-size: 11px;
      padding-right: 0;
    }
    .value {
      font-size: 13px;
    }
  }
`;

export const Avatar = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary} 0%,
    ${(props) => props.theme.colors.primaryHover} 100%
  );
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
  flex-shrink: 0;
`;

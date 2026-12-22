import styled, { css } from "styled-components";

// Peças visuais comuns do novo visual. Uma cor de ação (azul), status sempre com
// símbolo + texto (não só cor), números alinhados (tabular) e rótulos em frase normal.

export const Page = styled.div`
  width: 100%;
  max-width: 1280px;
  padding-bottom: 48px;
`;

export const PageHeader = styled.header`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px 16px;
  margin-bottom: 22px;

  .kicker { color: var(--fg-64748b, #64748b); font-size: 14px; }
  h1 { margin: 2px 0 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; color: var(--fg-0f172a, #0f172a); }
  p { margin: 4px 0 0; color: var(--fg-475569, #475569); font-size: 15px; }

  @media (max-width: 640px) {
    margin-bottom: 16px;
    .kicker { font-size: 13px; }
    h1 { font-size: 22px; }
    p { font-size: 13.5px; }
  }
`;

export const Card = styled.section`
  background: var(--bg-ffffff, #ffffff);
  border: 1px solid var(--bd-e2e8f0, #e2e8f0);
  border-radius: 12px;
  padding: ${(p) => (p.$flush ? "0" : "18px 20px")};
  min-width: 0;
  overflow: ${(p) => (p.$flush ? "hidden" : "visible")};

  h2 { margin: 0; font-size: 17px; font-weight: 700; color: var(--fg-0f172a, #0f172a); }

  @media (max-width: 640px) {
    padding: ${(p) => (p.$flush ? "0" : "14px")};
    h2 { font-size: 16px; }
  }
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: stretch;
  margin-top: 16px;
  > * { flex: 1 1 ${(p) => p.$basis || "320px"}; }
`;

const buttonBase = css`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 8px;
  font: inherit;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  text-decoration: none;
  &:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`;

export const PrimaryButton = styled.button`
  ${buttonBase};
  background: #2563eb;
  color: #ffffff;
  border: 0;
  &:hover:not(:disabled) { background: #1d4ed8; }
`;

export const SecondaryButton = styled.button`
  ${buttonBase};
  background: var(--bg-ffffff, #ffffff);
  color: var(--fg-0f172a, #0f172a);
  border: 1px solid var(--bd-cbd5e1, #cbd5e1);
  &:hover:not(:disabled) { background: var(--bg-f8fafc, #f8fafc); }
`;

// Filtros em fila: rótulos curtos e diretos, dividem a largura no celular.
export const FilterGroup = styled.div`
  display: flex;
  gap: 6px;
  @media (max-width: 640px) { width: 100%; > button { flex: 1 1 0; padding: 0 8px; } }
`;

export const FilterButton = styled.button`
  min-height: 40px;
  padding: 0 14px;
  border-radius: 999px;
  font: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid ${(p) => (p["aria-pressed"] ? "var(--bg-0f172a, #0f172a)" : "var(--bd-cbd5e1, #cbd5e1)")};
  background: ${(p) => (p["aria-pressed"] ? "var(--bg-0f172a, #0f172a)" : "var(--bg-ffffff, #ffffff)")};
  color: ${(p) => (p["aria-pressed"] ? "#ffffff" : "var(--fg-0f172a, #0f172a)")};
  &:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
`;

export const Money = styled.span`
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

// Status das entregas: símbolo + texto, para quem não distingue cores também entender.
const STATUS = {
  ok: { bg: "var(--bg-dcfce7, #dcfce7)", fg: "var(--fg-166534, #166534)", mark: "✓" },
  pendente: { bg: "var(--bg-fef3c7, #fef3c7)", fg: "var(--fg-854d0e, #854d0e)", mark: "○" },
  atrasado: { bg: "var(--bg-fee2e2, #fee2e2)", fg: "var(--fg-991b1b, #991b1b)", mark: "!" },
  aviso: { bg: "var(--bg-e0e7ff, #e0e7ff)", fg: "var(--fg-3730a3, #3730a3)", mark: "•" },
};

const Chip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px 3px 7px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  @media (max-width: 640px) { font-size: 12.5px; }
  background: ${(p) => STATUS[p.$tone].bg};
  color: ${(p) => STATUS[p.$tone].fg};
`;

export function StatusChip({ tone = "pendente", children }) {
  return (
    <Chip $tone={tone}>
      <span aria-hidden="true">{STATUS[tone].mark}</span>
      {children}
    </Chip>
  );
}

export const Muted = styled.span`
  color: var(--fg-64748b, #64748b);
  font-size: ${(p) => p.$size || "14px"};
`;

export const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// Enquanto carrega mostra o filho; se a busca falhou, avisa em vez de ficar "Carregando" para sempre.
export function Waiting({ error, children }) {
  if (!error) return children;
  // Falta de permissão não é servidor fora do ar: mostra o motivo que o servidor deu.
  if (error.response?.status === 403) {
    return <p role="alert" style={{ padding: 40, textAlign: 'center' }}>{error.response.data?.error || 'Você não tem permissão para ver isto.'}</p>;
  }
  return (
    <div role="alert" style={{ padding: 40, textAlign: 'center', color: 'var(--fg-991b1b, #991b1b)' }}>
      <p style={{ marginBottom: 12 }}>Não foi possível carregar. O servidor pode estar indisponível.</p>
      <SecondaryButton type="button" onClick={() => window.location.reload()}>Tentar de novo</SecondaryButton>
    </div>
  );
}

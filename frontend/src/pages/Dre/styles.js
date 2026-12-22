import styled, { keyframes } from "styled-components";

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;

export const Container = styled.div`
  width: 100%;
  padding-bottom: 40px;
  animation: ${fadeIn} 0.4s ease;
`;

export const Header = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 16px;
  h1 {
    font-size: 26px;
    color: var(--fg-1a202c, #1a202c);
    font-weight: 800;
  }
`;

export const MonthNavigator = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  background: var(--bg-ffffff, white);
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid var(--bd-e2e8f0, #e2e8f0);
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
  button {
    background: none;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    color: var(--fg-4a5568, #4a5568);
    transition: 0.2s;
    &:hover {
      color: var(--fg-3182ce, #3182ce);
    }
  }
`;

export const DREContainer = styled.div`
  background: var(--bg-ffffff, white);
  border-radius: 12px;
  border: 1px solid var(--bd-edf2f7, #edf2f7);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.04);
  overflow: hidden;
`;

export const DRERow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid var(--bd-edf2f7, #edf2f7);
  background: ${(props) => (props.$isTotal ? "var(--bg-f7fafc, #f7fafc)" : "var(--bg-ffffff, white)")};
  font-weight: ${(props) => (props.$isTotal ? "800" : "500")};
  font-size: ${(props) => (props.$isTotal ? "15px" : "14px")};
  color: ${(props) => props.$color || "var(--fg-2d3748, #2d3748)"};
  padding-left: ${(props) => (props.$indent ? "48px" : "24px")};
  transition: all 0.2s;

  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: ${(props) => (props.$isTotal ? "" : "var(--bg-f7fafc, #f7fafc)")};
  }

  @media (max-width: 600px) {
    flex-direction: column;
    gap: 8px;
    padding-left: ${(props) => (props.$indent ? "24px" : "16px")};
  }
`;

export const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
`;

export const SummaryCard = styled.div`
  background: ${(props) =>
    props.$highlight
      ? "linear-gradient(135deg, #1a202c 0%, #2d3748 100%)"
      : "var(--bg-ffffff, white)"};
  border: 1px solid var(--bd-edf2f7, #edf2f7);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.02);
  color: ${(props) => (props.$highlight ? "white" : "var(--fg-2d3748, #2d3748)")};

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    font-size: 15px;
    font-weight: 600;
    color: ${(props) => (props.$highlight ? "#e2e8f0" : "var(--fg-718096, #718096)")};
  }

  strong {
    font-size: 28px;
    font-weight: 800;
    display: block;
    margin-bottom: 8px;
  }
`;
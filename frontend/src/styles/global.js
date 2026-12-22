import { createGlobalStyle } from "styled-components";
import dark from "./dark";

export default createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    outline: 0;
    box-sizing: border-box;
  }

  /* Quem navega pelo teclado precisa ver onde está. */
  *:focus-visible {
    outline: 2px solid #3182ce !important;
    outline-offset: 2px;
  }

  body {
    background: var(--bg-pagina, #f7fafc); 
    -webkit-font-smoothing: antialiased;
    color: var(--fg-1a202c, #1a202c);
  }

  ${dark}

  body, button, textarea, select {
    font-family: 'Inter', 'Segoe UI', sans-serif;
    font-size: 15px; /* Fonte padrão do sistema */
  }

  /* 🔥 SEGREDO MOBILE: Obriga inputs a terem no mínimo 16px para evitar o zoom agressivo do iOS */
  input {
    font-family: 'Inter', 'Segoe UI', sans-serif;
    font-size: 16px !important; 
  }

  button {
    cursor: pointer;
  }

  /* Scrollbar Premium Global (Suave e Invisível até usar) */
  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: var(--bg-cbd5e0, #cbd5e0);
    border-radius: 10px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: var(--bg-a0aec0, #a0aec0);
  }
`;

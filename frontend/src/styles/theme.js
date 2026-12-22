// frontend/src/styles/theme.js

export const theme = {
  colors: {
    // Cores da Marca (BusinessFlow)
    primary: "#2563eb",
    primaryHover: "#1d4ed8",
    primaryLight: "var(--bg-ebf8ff, #ebf8ff)",

    // Cores de Fundo e Superfície
    background: "var(--bg-f7fafc, #f7fafc)",
    surface: "var(--bg-ffffff, #ffffff)",
    sidebar: "#1e293b", // Azul muito escuro/Slate

    // Texto
    text: "var(--fg-1a202c, #1a202c)",
    textSecondary: "var(--fg-64748b, #64748b)",
    textMuted: "var(--fg-a0aec0, #a0aec0)",

    // Status (Sucesso, Erro, Alerta)
    success: "#10b981",
    successLight: "var(--bg-d1fae5, #d1fae5)",
    danger: "#ef4444",
    dangerLight: "var(--bg-fee2e2, #fee2e2)",
    warning: "#f59e0b",
    warningLight: "var(--bg-fef3c7, #fef3c7)",

    // Bordas e Linhas
    border: "var(--bd-e2e8f0, #e2e8f0)",
  },
  // Tamanhos seguros para o Mobile (Apple/Google Guidelines)
  sizes: {
    minTouchTarget: "44px",
    borderRadius: "8px",
  },
};

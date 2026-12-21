import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // REACT_APP_ continua valendo: é o nome da variável já configurada na Vercel.
  envPrefix: ["VITE_", "REACT_APP_"],
  // Porta 3000 porque é a origem que a API libera no CORS local.
  server: { port: 3000 },
  build: { outDir: "build" },
  test: {
    environment: "jsdom",
    globals: true,
    mockReset: true,
  },
});

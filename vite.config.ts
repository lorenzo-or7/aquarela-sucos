import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: o build abre em qualquer subdiretório (rotas por hash, sem fallback de servidor)
export default defineConfig({
  base: process.env.AQUARELA_BASE ?? './',
  plugins: [react()],
  server: { port: 5180, strictPort: false },
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
});

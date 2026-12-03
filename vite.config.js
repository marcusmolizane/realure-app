import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' faz o app funcionar em qualquer subcaminho (ex.: GitHub Pages /realure-app/)
export default defineConfig({
  base: './',
  plugins: [react()],
});

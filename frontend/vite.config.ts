import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({
  worker: {format: 'es'},
  plugins: [react(), tailwind()],
  // Prebundle the worker-only parser before a Studio session starts in development.
  optimizeDeps: {include: ['read-excel-file/browser']},
  server: {fs: {strict: true, deny: ['**/.env*','**/.git/**','**/.local/**','**/backend/assets/**']}, proxy: {'/api': 'http://127.0.0.1:8080'}},
});

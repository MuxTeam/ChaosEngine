import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  root: 'static/app',
  base: './',
  resolve: mode === 'e2e' ? { alias: { '@forge/bridge': fileURLToPath(new URL('./tests/e2e/bridgeMock.ts', import.meta.url)) } } : undefined,
  build: { outDir: 'dist', emptyOutDir: true },
}));

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  root: 'static/app',
  base: './',
  resolve: { alias: mode === 'e2e' ? [{find:'./transport.ts',replacement:fileURLToPath(new URL('./tests/e2e/bridgeMock.ts', import.meta.url))}]
    : mode === 'e2e-judge' ? [{find:'@forge/bridge',replacement:fileURLToPath(new URL('./tests/e2e/jiraBridgeMock.ts', import.meta.url))}] : [] },
  build: { outDir: 'dist', emptyOutDir: true },
}));

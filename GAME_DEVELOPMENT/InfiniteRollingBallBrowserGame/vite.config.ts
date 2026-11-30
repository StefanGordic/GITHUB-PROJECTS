import { defineConfig } from 'vite';

// Rapier "-compat" build embeds its WASM as base64, so no WASM plugin is needed.
export default defineConfig({
  server: { port: 5173, open: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 2500 },
});

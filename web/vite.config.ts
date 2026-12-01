import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // The API allows only this origin in development (WEB_ORIGIN), so never move to another port.
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    env: { VITE_API_URL: 'http://api.test' },
    setupFiles: ['src/test/setup.ts'],
  },
});

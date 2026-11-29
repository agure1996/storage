/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The API runs on the Spring Boot server (wordnomad-api, port 8765).
// In development, Vite forwards /api calls there, so the browser only ever talks to one origin.
const API = process.env.WORDNOMAD_API ?? 'http://127.0.0.1:8765';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    // /api: the backend. /audio: the recorded native voices it serves from ../wordnomad-audio.
    proxy: { '/api': API, '/audio': API },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});

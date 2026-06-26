/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/gken-study-app-v2/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        navigateFallback: '/gken-study-app-v2/index.html',
      },
      manifest: {
        name: 'G検定学習支援',
        short_name: 'G検定',
        description: 'G検定受験者向け学習支援アプリ',
        theme_color: '#1a56db',
        background_color: '#f9fafb',
        display: 'standalone',
        start_url: '/gken-study-app-v2/',
        icons: [
          { src: '/gken-study-app-v2/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/gken-study-app-v2/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/services/**', 'src/hooks/**'],
      exclude: ['src/pages/**', 'src/main.tsx', 'src/types/**'],
      thresholds: {
        lines: 80,
        branches: 75,
      },
    },
  },
});

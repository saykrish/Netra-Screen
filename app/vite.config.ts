import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png', 'audio/*.mp3'],
      manifest: {
        name: 'NetraScreen',
        short_name: 'NetraScreen',
        description: 'Offline anemia risk screening aid for ASHA health workers',
        theme_color: '#0D9488',
        background_color: '#FFFFFF',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 64 * 1024 * 1024,
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,woff,woff2,mp3,wasm,mjs,onnx,json}',
        ],
        globIgnores: ['assets/ort-*.wasm'],
        navigateFallback: '/index.html',
      },
    }),
  ],
});

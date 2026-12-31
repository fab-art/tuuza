import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'TUUZA Pharmacy',
        short_name: 'TUUZA',
        description: 'Pharmacy procurement and inventory management',
        theme_color: '#073b3a',
        background_color: '#f5f7f6',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        lang: 'en',
        categories: ['medical', 'business', 'productivity'],
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'],
        // Fetched on first use instead of on install: the catalogue is only
        // needed to seed IndexedDB once, and xlsx only for import/export.
        globIgnores: ['**/data/medicines.json', '**/assets/xlsx-*.js'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/xlsx-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'tuuza-xlsx', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: /\/data\/medicines\.json$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'tuuza-catalogue', expiration: { maxEntries: 1 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } },
  },
  server: { port: 5173 },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,

      includeAssets: [
        'recly.svg',
        'apple-touch-icon-180x180.png',
      ],

      manifest: {
        id: '/',
        name: 'Recly - Screen Recorder',
        short_name: 'Recly',
        description: 'Record, edit and manage videos locally.',
        theme_color: '#7c5cfc',
        background_color: '#09090b',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        categories: ['productivity', 'utilities'],

        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,webmanifest}',
        ],

        globIgnores: [
          '**/ffmpeg/**',
        ],

        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',

        runtimeCaching: [
          {
            urlPattern: /\/ffmpeg\/ffmpeg-core\.(js|wasm)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'recly-ffmpeg-v1',
              cacheableResponse: {
                statuses: [200],
              },
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },

      devOptions: {
        enabled: false,
      },
    }),
  ],

  build: {
    target: 'es2022',
    sourcemap: false,
  },
})

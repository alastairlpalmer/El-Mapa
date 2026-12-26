/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { offlineFiles } from './scripts/vite/offlineFiles';
import { voiceBundles } from './scripts/vite/voiceBundles';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

/**
 * The server answers a missing file with the start page. That answer must not be saved.
 * This function is copied into the service worker as text: it can use nothing from here.
 */
const realFilesOnly = {
  cacheWillUpdate: async ({ response }: { response: Response }) =>
    response.status === 200 && !response.headers.get('content-type')?.includes('text/html')
      ? response
      : null,
};

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    offlineFiles(path('./assets'), ['art', 'audio']),
    // The free Cloudflare plan serves at most 20,000 files: the voices go in bundles.
    voiceBundles(path('.')),
    // PWA (Phase 3): the game works offline and installs on a phone.
    // The end-to-end tests build without it, so a cached old build never answers a test.
    VitePWA({
      disable: mode === 'e2e',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: 'El Mapa del Tiempo',
        short_name: 'El Mapa',
        description: 'A game that teaches Castilian Spanish.',
        lang: 'en-GB',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#FBF6EC',
        theme_color: '#1D5F66',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The first visit saves the code, the fonts and the icons only (about 4 MB).
        // Pictures and voices (more than 60 MB) are saved when the player meets them, or
        // all together with "Download all files" in the settings.
        globPatterns: ['**/*.{js,css,html,woff2,webmanifest}', 'icons/*'],
        globIgnores: ['**/*{cyrillic,vietnamese}*', 'icons/share.jpg'],
        // The engine chunk is large.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/privacy/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // The name of a voice bundle (or a voice file in development) changes when the
            // sound changes: a saved file stays correct.
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && /^\/audio\/(vb|voice)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'el-mapa-voices', plugins: [realFilesOnly] },
          },
          {
            // The index of the bundles changes with each new version of the game.
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && url.pathname === '/audio/voice-index.json',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'el-mapa-voices',
              networkTimeoutSeconds: 4,
              plugins: [realFilesOnly],
            },
          },
          {
            // The name of a picture stays the same: show the saved one, and get the new one.
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/art/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'el-mapa-art', plugins: [realFilesOnly] },
          },
        ],
      },
    }),
  ],
  // Art and audio live in assets/ (studio layout), not public/.
  publicDir: 'assets',
  build: {
    // The game, and the privacy page.
    rolldownOptions: { input: [path('./index.html'), path('./privacy/index.html')] },
  },
  resolve: {
    alias: {
      '@': path('./src'),
      '@content': path('./content'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/content/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
}));

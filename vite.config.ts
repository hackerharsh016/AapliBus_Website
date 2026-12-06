import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { getAppVersionInfo } from './scripts/app-version.mjs';

const appVersion = getAppVersionInfo();

function emitVersionJsonPlugin(): Plugin {
  return {
    name: 'emit-version-json',
    generateBundle(_options, _bundle) {
      if (this.environment?.name === 'ssr') return;
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(
          {
            name: 'AapliBus',
            version: appVersion.version,
            buildId: appVersion.buildId,
            fullVersion: appVersion.fullVersion,
            builtAt: appVersion.builtAt,
          },
          null,
          2,
        ),
      });
    },
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion.version),
    __PWA_BUILD_ID__: JSON.stringify(appVersion.buildId),
    __APP_BUILT_AT__: JSON.stringify(appVersion.builtAt),
  },
  plugins: [
    react(),
    tailwindcss(),
    emitVersionJsonPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/favicon.svg',
        'data/aaplibus_kmt_timetable.json',
      ],
      manifest: {
        id: `/?v=${appVersion.fullVersion}`,
        name: 'AapliBus — Kolhapur KMT Timetable',
        short_name: 'AapliBus',
        description:
          'Offline-first Kolhapur Municipal Transport (KMT) bus schedules, stop discovery, and route explorer.',
        theme_color: '#F8FAFC',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'icons/favicon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/apk\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

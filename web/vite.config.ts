import { fileURLToPath } from 'node:url';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const directory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  plugins: [
    react(),
    // eslint-disable-next-line new-cap -- VitePWA — фабрика плагина, не конструктор.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'WireFramePrompter — макет в промпт для ИИ',
        short_name: 'WireFramePrompter',
        description:
          'Визуальный конструктор текстовых макетов и промптов для LLM.',
        theme_color: '#f8f8f8',
        background_color: '#f8f8f8',
        display: 'standalone',
        orientation: 'any',
        lang: 'ru',
        start_url: './',
        icons: [
          {
            src: './icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: './icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  server: { port: 3000 },
  resolve: {
    alias: [
      {
        find: /^@\/core$/,
        replacement: path.resolve(directory, '../packages/core/src/index.ts'),
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(directory, '../packages/editor-ui/src')}/`,
      },
      {
        find: /^@wireframeprompter\/core$/,
        replacement: path.resolve(directory, '../packages/core/src/index.ts'),
      },
      {
        find: /^@wireframeprompter\/editor-ui\/styles\.css$/,
        replacement: path.resolve(
          directory,
          '../packages/editor-ui/src/index.css',
        ),
      },
      {
        find: /^@wireframeprompter\/editor-ui$/,
        replacement: path.resolve(
          directory,
          '../packages/editor-ui/src/index.ts',
        ),
      },
    ],
  },
});

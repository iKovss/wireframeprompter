import { fileURLToPath } from 'node:url';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const directory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: directory,
  base: './',
  plugins: [react()],
  build: {
    outDir: path.resolve(directory, '../dist'),
    emptyOutDir: true,
  },
  resolve: {
    alias: [
      {
        find: /^@\/core$/,
        replacement: path.resolve(
          directory,
          '../../packages/core/src/index.ts',
        ),
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(directory, '../../packages/editor-ui/src')}/`,
      },
      {
        find: /^@wireframeprompter\/core$/,
        replacement: path.resolve(
          directory,
          '../../packages/core/src/index.ts',
        ),
      },
      {
        find: /^@wireframeprompter\/editor-ui\/styles\.css$/,
        replacement: path.resolve(
          directory,
          '../../packages/editor-ui/src/index.css',
        ),
      },
      {
        find: /^@wireframeprompter\/editor-ui$/,
        replacement: path.resolve(
          directory,
          '../../packages/editor-ui/src/index.ts',
        ),
      },
    ],
  },
});

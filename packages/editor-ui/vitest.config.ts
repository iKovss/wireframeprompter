import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@\/core$/,
        replacement: source('../core/src/index.ts'),
      },
      {
        find: /^@\//,
        replacement: `${source('./src')}/`,
      },
    ],
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});

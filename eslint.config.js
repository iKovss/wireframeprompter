import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { FlatCompat } from '@eslint/eslintrc';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default defineConfig([
  globalIgnores([
    '**/dist/**',
    '**/dist-extension/**',
    '**/dist-mcpb/**',
    '**/node_modules/**',
  ]),
  {
    files: ['**/*.{ts,tsx,mjs}'],
    extends: [
      js.configs.recommended,
      ...compat.extends('google'),
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettier,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // JSDoc на каждой функции не требуем — только форматирование и качество кода.
      'require-jsdoc': 'off',
      'valid-jsdoc': 'off',
      // Тройной слеш — reference-директивы TypeScript (vite-env.d.ts).
      'spaced-comment': ['error', 'always', { markers: ['/'] }],
    },
  },
]);

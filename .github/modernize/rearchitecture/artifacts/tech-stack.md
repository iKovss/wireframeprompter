# Existing technology stack

## Languages and runtimes

- TypeScript and TSX; browser output targets modern browsers through Vite. Extension and MCP bundles target Node.js 24 (`scripts/build-node.mjs`).
- Node.js requirement in the package manifest: `>=24.0.0`; `.nvmrc` contains `24`.
- pnpm is pinned as `pnpm@11.10.0`.
- VS Code engine requirement: `^1.146.0`; extension uses VS Code's MCP definition provider API.
- TypeScript compiler: `~5.9.3`, strict checking enabled; browser app uses ES2022/DOM libraries and bundler module resolution.
- ESM package (`"type": "module"`); esbuild outputs CommonJS for Extension Host and MCP.

## Frameworks and build/test tools

- React `^19.2.0`, React DOM `^19.2.0`, Vite `^7.2.4`, `@vitejs/plugin-react` `^5.1.1`.
- PWA: `vite-plugin-pwa` `^2.0.0`; `vite.config.ts` configures installable app metadata, service worker, caching, and relative asset paths.
- VS Code API types `^1.146.0`; packaging through `@vscode/vsce` `^3.9.2`.
- MCP TypeScript SDK: `@modelcontextprotocol/server` `^2.4.0`; client `^2.4.0` is used by tests. Runtime transport is stdio.
- Input validation: Zod `^4.6.7`.
- Bundling: esbuild `^0.28.2`.
- Tests: Vitest `^4.1.12`.
- Linting: ESLint `^9.39.1`, `typescript-eslint` `^8.46.4`, React Hooks plugin `^7.0.1`, React Refresh plugin `^0.4.24`.
- Styling: CSS, Tailwind CSS `^3.4.19`, `tailwindcss-animate` `^1.0.7`, `tw-animate-css` `^1.4.0`, PostCSS `^8.5.6`, Autoprefixer `^10.4.23`.
- Icons/fonts: `lucide-react` `^0.562.0`, `@fontsource-variable/inter` `^5.3.0`, `@fontsource/fira-code` `^5.3.0`.
- Build override: `cross-spawn` pinned to `7.1.1`.

## Declared dependencies

Runtime dependencies:

| Dependency | Declared version |
|---|---:|
| `@fontsource-variable/inter` | `^5.3.0` |
| `@fontsource/fira-code` | `^5.3.0` |
| `@modelcontextprotocol/server` | `^2.4.0` |
| `lucide-react` | `^0.562.0` |
| `react` | `^19.2.0` |
| `react-dom` | `^19.2.0` |
| `zod` | `^4.6.7` |

Development dependencies:

| Dependency | Declared version |
|---|---:|
| `@eslint/js` | `^9.39.1` |
| `@modelcontextprotocol/client` | `^2.4.0` |
| `@types/node` | `^24.10.1` |
| `@types/react` | `^19.2.5` |
| `@types/react-dom` | `^19.2.3` |
| `@types/vscode` | `^1.146.0` |
| `@vitejs/plugin-react` | `^5.1.1` |
| `@vscode/vsce` | `^3.9.2` |
| `autoprefixer` | `^10.4.23` |
| `esbuild` | `^0.28.2` |
| `eslint` | `^9.39.1` |
| `eslint-plugin-react-hooks` | `^7.0.1` |
| `eslint-plugin-react-refresh` | `^0.4.24` |
| `globals` | `^16.5.0` |
| `kimi-plugin-inspect-react` | `^1.0.3` |
| `postcss` | `^8.5.6` |
| `tailwindcss` | `^3.4.19` |
| `tailwindcss-animate` | `^1.0.7` |
| `tw-animate-css` | `^1.4.0` |
| `typescript` | `~5.9.3` |
| `typescript-eslint` | `^8.46.4` |
| `vite` | `^7.2.4` |
| `vite-plugin-pwa` | `^2.0.0` |
| `vitest` | `^4.1.12` |

## Packaging and configuration facts

- `app/package.json` is simultaneously a VS Code extension manifest (`main`, `engines.vscode`, `activationEvents`, `contributes`) and the package manifest for web, extension, MCP, tests, and all dependencies. It has one `version: 2.0.0` and `private: true`.
- `build` runs `build:web`, `build:extension`, and `build:mcp`; `package` runs the full build then `vsce package --no-dependencies`. Webview UI assets and PWA assets share the Vite output directory.
- `vite.config.ts` sets `base: './'`, port `3000`, React plugin, PWA registration and Workbox rules. The browser entry conditionally avoids service-worker registration inside VS Code.
- `tsconfig.json` references `tsconfig.app.json` and `tsconfig.node.json`; source alias `@/*` maps to `src/*`.
- `pnpm-workspace.yaml` contains dependency build-script allowlisting but no package globs. No separate product package manifests or product-specific version fields are present.
- The MCP server's protocol metadata independently hardcodes `version: '2.0.0'` in `src/mcp/server.ts`, rather than deriving it from a separately versioned MCP package.

No dependency or API is classified here as deprecated/EOL: the inspected manifests establish declared ranges, not upstream support status or runtime usage status.

# Project structure

## Classification

Current project: one Git repository with one pnpm package under `app/`. It contains a React frontend/PWA, a VS Code extension, and a local stdio MCP process. There is no remote backend, database, or independently versioned web package today; this is not yet a multi-package monorepo.

The repository root also contains a static `index.html` and `styles.css` example. The active Vite entry point is `app/index.html`; the root HTML is not referenced by the package build scripts.

## Current filesystem layout

```text
wireframeprompter/
├── README.md
├── AGENTS.md
├── Установка и формат проекта.md
├── index.html                 standalone static example; not the Vite entry
├── styles.css                 styles for the static example
└── app/                       only package root; package.json version 2.0.0
    ├── package.json           both VS Code extension manifest and web build scripts
    ├── pnpm-lock.yaml
    ├── pnpm-workspace.yaml
    ├── index.html             Vite browser/Webview HTML entry
    ├── vite.config.ts         React + PWA build
    ├── scripts/build-node.mjs esbuild for Extension Host and MCP
    └── src/
        ├── main.tsx, App.tsx, index.css, vite-env.d.ts
        ├── components/        15 files
        ├── core/              11 files (including 2 tests)
        ├── extension/          4 files
        ├── hooks/              3 files
        ├── mcp/                8 files (including 1 test)
        ├── platform/           1 file
        └── styles/             4 files
```

`app/src/` contains 50 files: 31 `.ts`, 14 `.tsx`, and 5 `.css`. Counts are from `rg --files src`, grouped by the first directory level. The total is source files only and excludes root docs, configs, assets, lockfiles, generated output, and the static example.

## Layers and functional areas

- **React presentation:** `app/src/components/` (15 files), `app/src/hooks/` (3), `app/src/App.tsx`, and `app/src/styles/` (4) implement the editor, properties inspector, prompt output, dialogs, proposal review, keyboard interaction, clipboard, and history.
- **Domain and pure transformations:** `app/src/core/` (11 files) defines layout documents, geometry, serialization, prompt/JSON/scheme generation, proposal state transitions, and focused tests. The code is shared by the browser UI, VS Code extension, and MCP.
- **Platform boundary:** `app/src/platform/host.ts` implements browser and VS Code host adapters behind one `HostAdapter`; the same React UI chooses an adapter at runtime based on `window.acquireVsCodeApi`.
- **VS Code host integration:** `app/src/extension/` (4 files) registers commands/MCP provider, manages the Webview, workspace files, editor and chat insertion.
- **MCP protocol and persistence:** `app/src/mcp/` (8 files) registers eight tools and one resource, validates inputs, formats results, and stores proposals/review requests as workspace files.
- **Build and product metadata:** `app/package.json` combines npm dependencies, web build scripts, VS Code contribution manifest, engine constraints, and VSIX packaging. `vite.config.ts` also emits PWA assets. `scripts/build-node.mjs` emits separate Node bundles inside this same package.

## Entry points and runtime reachability

- Browser/PWA: `app/index.html` → `app/src/main.tsx` → `app/src/App.tsx`; Vite emits the browser bundle and PWA assets into `app/dist/`.
- VS Code extension: `app/package.json::main` → `app/dist-extension/extension.cjs`, built from `app/src/extension/extension.ts`. The extension creates a Webview and loads the same Vite `dist/` output as its UI.
- MCP: the VS Code MCP provider launches `app/dist-extension/mcp-server.cjs`, built from `app/src/mcp/index.ts`; standalone use requires `WIREFRAMEPROMPTER_WORKSPACE`.
- Static sample: repository-root `index.html` loads repository-root `styles.css`; it is not connected to the active build.

## Packaging boundary relevant to the requested separation

The requested target has two independently versioned and publishable products in distinct filesystem subdirectories: a web product and a VS Code extension. The current `app/` package does not enforce that boundary: a single `version` and manifest own both, and VSIX packaging consumes the same web build. Shared domain/file-format behavior is currently in `app/src/core/`; host-specific behavior is split only at runtime in `platform/host.ts`. Whether the shared core becomes a separately versioned package or is copied/bundled into both products remains a design decision.

# Contributing to WireFramePrompter

Thanks for your interest in the project! This document describes how to report issues, set up a development environment, and submit changes.

## Code of conduct

By participating in this project you agree to follow the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Reporting bugs and suggesting features

Issues go to the [GitHub repository](https://github.com/iKovss/wireframeprompter). Please use the issue forms:

- **Bug report** — something works incorrectly. Include the product (web app / VS Code extension / MCP server), steps to reproduce, expected and actual behavior. Screenshots help a lot for UI bugs.
- **Feature request** — describe the problem first, then the proposed solution.

Issue descriptions and commits may be in Russian or English — both are fine.

Security issues follow a separate process: see [SECURITY.md](./SECURITY.md). Do not open public issues for vulnerabilities.

## Development setup

Dependencies: Node.js 24+ and pnpm 11 (see `.nvmrc` and the `packageManager` field in `package.json`).

```bash
pnpm install --frozen-lockfile

pnpm --filter @wireframeprompter/web dev    # web app
pnpm --filter wireframeprompter dev         # VS Code extension
```

For a detailed architecture overview and development conventions (code style, module boundaries, i18n) see [AGENTS.md](./AGENTS.md).

## Before submitting a PR

Run from the repository root:

```bash
pnpm test                # Vitest: core, proposal, MCP server
pnpm lint                # ESLint
pnpm build:web           # TypeScript check + Vite/PWA build
pnpm build:extension     # Webview + Extension Host + MCP bundles
```

A few rules that are easy to miss:

- Keep `packages/core` free of React, DOM, `localStorage`, Node.js and VS Code API dependencies.
- Keep source and hand-maintained files at or under 300 lines.
- New user-facing UI strings go through the i18n dictionary (`packages/editor-ui/src/i18n.ts`), not as inline literals.
- Follow the Google code style enforced by Prettier and ESLint: two-space indentation, single quotes, semicolons, 80 columns. Run `pnpm format` before committing — manual formatting is not required.
- Web app and extension are versioned independently; if your change is release-worthy, update the changelog and version with `pnpm release -- <web|extension> <major|minor|patch>`.
- If your change affects anything documented in `AGENTS.md`, update `AGENTS.md` in the same PR.

## License

By contributing you agree that your contributions are licensed under the project [MIT license](./LICENSE).

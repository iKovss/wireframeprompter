# Existing data model

## Persistence

There is no SQL/NoSQL database, ORM, migration framework, or server-side persistence. Browser state is stored in `localStorage`; VS Code and MCP share JSON files below the first workspace folder in `.wireframeprompter/`. Writes to proposal and review-request files use a temporary file followed by rename.

## Entities and relationships

### `LayoutDocument` — `app/src/core/types.ts`

Fields: `format: 'wireframeprompter-layout'`, `version: 1`, `id`, `name`, `width`, `height`, `gridSize`, `showGrid`, `elements: LayoutElement[]`, `settings: ExportSettings`, `createdAt`, `updatedAt`.

One document contains zero or more layout elements and one export-settings object. JSON parsing requires positive width, height, and grid size, the known format/version, and valid element fields.

### `LayoutElement` — `app/src/core/types.ts`

Fields: `id`, `type` (`rectangle | square | line | text`), `x`, `y`, `width`, `height`, `label`, optional `comment`, optional `role`, `z`, `locked`, and optional line endpoint `x2`/`y2`.

Elements belong to one layout document. Position uses top-left origin and document-point units; `z` controls layer order. Lines carry an optional endpoint in addition to the base geometry.

### `ExportSettings` — `app/src/core/types.ts`

Fields: `style` (`unicode | ascii`), `density` (`100 | 75 | 50 | 35 | 25`), `language` (`ru | en`), `target`, `responsive`, optional `includeDimensions`, and `instructions`. One object belongs to a `LayoutDocument`.

### `GeneratedLayout` — `app/src/core/types.ts`, `app/src/core/generateJson.ts`

Output contract `wfp-layout` version 1. Contains document metadata (`name`, optional `viewport`, coordinate origin, units, responsive flag) and generated elements (`id`, `type`, optional `role`, `label`, optional `comment`, bounds, `zIndex`, optional line endpoint). It is generated from a `LayoutDocument`; it is not persisted as a separate entity by the application.

### `LayoutProposal` — `app/src/core/proposal.ts`

Fields: `format: 'wireframeprompter-layout-proposal'`, `version: 1`, `id`, `groupId`, `title`, `summary`, `rationale`, nested `document: LayoutDocument`, `status`, `revision`, optional `feedback`, `createdAt`, `updatedAt`.

One proposal contains one layout document and may contain one feedback object. Status values are `draft`, `in_review`, `accepted`, `changes_requested`, or `archived`. A proposal is stored as `.wireframeprompter/proposals/<id>.wireframeprompter-proposal.json`.

### `ProposalFeedback` — `app/src/core/proposal.ts`

Fields: `comment`, `updatedAt`. Optional one-to-one value on `LayoutProposal`; created when a person accepts a proposal or requests changes.

### `ReviewRequest` — `app/src/core/proposal.ts`

Fields: `format: 'wireframeprompter-review-request'`, `version`, `proposalIds: string[]`, `note`, `createdAt`. A request references one or more proposal IDs and is persisted as `.wireframeprompter/review-request.json`; the VS Code extension watches this file.

## Storage by host

- Browser: one autosaved `LayoutDocument`, proposal collection and theme in browser-local `localStorage` keys.
- VS Code: current document is mirrored into Webview state; workspace project is serialized as JSON; last opened URI is in extension `workspaceState`.
- MCP: proposals and review request are JSON files in the workspace; MCP and VS Code extension use the same `ProposalStore` and file formats.

## Transaction boundaries

No database transactions. `ProposalStore.save` and `requestReview` provide per-file atomic replacement through a temporary file and `rename`; multiple proposal saves followed by review-request creation are sequential operations, not a single multi-file transaction.

## Key entities

1. `LayoutDocument` — editable wireframe and persisted project format.
2. `LayoutElement` — rectangle, square, line, or text primitive positioned on the canvas.
3. `ExportSettings` — output language, scheme style/density, responsiveness, and instructions.
4. `GeneratedLayout` — normalized geometry payload consumed by implementation prompts.
5. `LayoutProposal` — agent-authored versioned candidate layout with lifecycle status.
6. `ProposalFeedback` — person's decision comment and timestamp.
7. `ReviewRequest` — bridge record that asks the VS Code extension to show selected proposals.

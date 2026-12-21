# WireFramePrompter

**English | [Русский](./README.ru.md)**

[![WireFramePrompter MCP server](https://mcprush.com/badge/wireframeprompter-mcp/card.svg)](https://mcprush.com/to/wireframeprompter-mcp?ref=badge)

Modern models write code successfully, but often miss the mark when interpreting user requests. That's scary when it comes to security and data — and UI is no exception. "Further right" — relative to what? "A bit higher" — by how much? "Wider" — how many times, and at the expense of what; or maybe a horizontal scroll is needed? In live speech we close these gaps with gestures and shared context.

In a chat there is no way to gesture, spelling out the visual image in your head is often tedious — and sometimes users misuse terms they picked up somewhere without checking their meaning, hurting their own project. The AI agent takes what it is given and fills the gaps to its own taste — and its taste is statistical...

This project exists to solve that problem. It is a visual wireframe builder that turns a hand-drawn page structure into a precise technical spec for an AI agent — so precise that writing it yourself would be slower than just writing the code. On the other hand, WireFramePrompter lets the agent propose layout variants in response to a user request — faster and cheaper than the full HTML pages normally used to negotiate ideas.

## Contents

- [How it works](#how-it-works)
- [What you gain](#what-you-gain)
- [Ways to use it](#ways-to-use-it)
- [Settings and hotkeys](#settings-and-hotkeys)
- [Contributing](#contributing)
- [Forking the project](#forking-the-project)
- [License](#license)
- [Afterword](#afterword)

**Try it right now — no installation, no IDE integration:** [wireframeprompter.kovss.com/app/](https://wireframeprompter.kovss.com/app/)

## How it works

**Scenario 1. Generating an AI prompt from a UI mockup.** Instead of describing the interface in words, you draw it: a few rectangles, a line, a label or two — the whole page structure takes minutes, not an hour of writing. WireFramePrompter turns the sketch into a structured prompt with exact coordinate values in three planes to hand to the agent. The prompt is generated according to your requirements, and you can tell the AI whether the sizes must be followed exactly or the mockup only shows the relative placement of elements. You can use both the `wfp-layout` JSON with the exact geometry of every element and the Unicode/ASCII diagram as a compact auxiliary representation. Paste it into the agent chat — and the agent implements the interface by coordinates, planes and layer order, instead of relying on its interpretation of your (let's be honest, not always precise and correct) description.

**Scenario 2. Visualizing the agent's proposals as a wireframe.** With the extension and its MCP server, the agent's layout ideas become visual instead of walls of text: the agent produces `wfp-layout` JSON, and the extension renders it as an SVG mockup for you to check — or the agent prints a Unicode/ASCII diagram right in the chat. Both are an order of magnitude cheaper in tokens than the full HTML mockups agents generate with common preview skills. When reviewing, you attach comments directly to the mockup — no need to describe "move this up, delete that, swap these two" in prose — and return structured JSON the agent applies without interpretation or guesswork. Implementation materials unlock only after you explicitly accept a variant.

## What you gain

1. **Faster development.** Fewer iterations when building UI with AI — the first version is already close to what you meant.
2. **Lower token costs.** No repeated attempts to explain your vision, and the agent gets a much cheaper format for visualizing proposed layouts and UI edits than HTML mockups.
3. **More control over the result.** You switch the dialogue with the agent from narrative descriptions to the language of exact coordinates — object placement on the planes and layers of the interface.
4. **Less cognitive load.** Minutes of sketching instead of hours of writing a precise, detailed spec.
5. **Fewer surprises from terminology gaps.** No more "asked for a drawer — got a sidebar that breaks the main area of the screen".
6. **Less stress and frustration.** No irritation growing with every new garbage UI version the AI cheerfully generates while drifting further and further from the original context.

## Ways to use it

### Web app (PWA)

A full-featured editor in the browser: [open the web version](https://wireframeprompter.kovss.com/app/). Installs as an app, works offline, projects stay in localStorage. The static build from `web/dist` is independent — host it anywhere. Like the rest of the project, it is local: no cloud, no accounts, no telemetry.

### VS Code extension

The builder inside your editor: autosave to `.wireframeprompter/`, a documents panel for the workspace, prompt insertion into the agent chat (Agents / Chat), automatic MCP registration. Install from the [VS Code Marketplace](https://marketplace.visualstudio.com/) or [Open VSX](https://open-vsx.org/), or grab a VSIX from [GitHub releases](https://github.com/iKovss/wireframeprompter/releases).

The web app and the VS Code extension have an identical look and toolset:

![Layout editor — dark and light themes](landing/screenshots/workflow-editor.png)

![Ready prompt and Layout JSON for the agent](landing/screenshots/workflow-prompt.png)

### MCP server

Eight tools for any MCP-compatible client (Claude Desktop, Cursor and others). The server runs as a local stdio process — everything happens on your machine, nothing is sent anywhere:

```json
{
  "mcpServers": {
    "wireframeprompter": {
      "command": "node",
      "args": ["/absolute/path/to/vscode-extension/dist-extension/mcp-server.cjs"],
      "env": { "WIREFRAMEPROMPTER_WORKSPACE": "/absolute/path/to/workspace" }
    }
  }
}
```

- `create_layout_proposal` — create a proposal, get its id, diagram and JSON;
- `update_layout_proposal` — update description or geometry; new geometry resets the decision;
- `list_layout_proposals` — list proposals with groupId and status filters;
- `get_layout_proposal` — full document and representations of a variant;
- `compare_layout_proposals` — compare 2–4 variants and their differences;
- `present_layout_proposals` — send 1–4 variants to human visual review;
- `get_layout_review` — review status, revision and user comment;
- `prepare_layout_implementation` — implementation materials, accepted variants only.

Also available as an MCP Bundle (`.mcpb`) from the official MCP Registry.

## Settings and hotkeys

Version 0.2.0 added settings that improve the UX of working with the editor. The header now has a gear icon that opens the editor settings:

- **Canvas size presets** (1920×1080, 1440×900, 1366×768, 960×640) — the starting sheet for new layouts: tune it to your monitor's aspect ratio and resolution for comfortable work; the values persist between sessions.
- **Default grid step** — nothing to explain, just set the positioning precision you need on the canvas.
- **Auto-switch to the cursor after drawing** and **right-click to repeat the last tool** — together they give a CAD-like UX: draw a rectangle, immediately move or resize it, right-click an empty spot on the canvas to place the next one of the same kind — no trips back to the toolbar, no extra clicks. A very useful feature that speeds up the work; anyone used to CAD systems will surely appreciate it. If you prefer picking the tool explicitly from the toolbar every time, just uncheck the boxes.
- **Color coding** — every block (rectangle, square, button) gets its own background, so regions of the layout are recognizable at a glance. It complements the visual way of telling layer order. Only pastel shades are used, so there is no sudden eye-searing contrast.
- **Editor background** — change the editor area color independently of the theme. The sheet color follows the theme or is pinned to one of the preset colors: light, dark or gray. The colors are chosen from years of hands-on drafting experience, so elements stay clearly visible and distinguishable.
- **Context menu on right-click** — right-click an object to add or edit its comment, move it one level or to the top/bottom, lock/unlock it, or delete it. In an active drawing tool, right-click opens the tool selector instead.

Current-document properties (name, width × height, grid step, "Require responsive layout") are edited in the Inspector. The MCP server takes a single setting — the `WIREFRAMEPROMPTER_WORKSPACE` variable, see the configuration example above.

Hotkeys:

| Keys | Action |
| --- | --- |
| `V` / `T` / `B` / `R` / `L` | Select / Text / Button / Rectangle / Line tool |
| `H` or hold `Space` | Pan the canvas |
| `Alt` while drawing | Draw a square instead of a rectangle |
| `Shift` while resizing | Keep proportions |
| Arrows, `Shift`+arrows | Move selection by one grid step (×5 with Shift) |
| Double-click an element | Edit its label |
| Right-click | Object actions or tool selection |
| `Delete` / `Esc` | Delete selection / clear selection |
| `Ctrl/Cmd`+`C`, `V`, `D` | Copy, paste, duplicate |
| `Ctrl/Cmd`+`Z` / `Shift`+`Z` | Undo / redo |

## Contributing

Issues and PRs go to the [GitHub repository](https://github.com/iKovss/wireframeprompter). See [CONTRIBUTING.md](./CONTRIBUTING.md) for the bug report and PR process, development setup and required checks. Security vulnerabilities are handled per [SECURITY.md](./SECURITY.md).

## Forking the project

For anyone who wants to take the project as a foundation for further independent development or to embed it into their own products — there are no restrictions whatsoever. The author would appreciate a mention in your credits, though ;)
The project is published under the MIT license, which allows any use of the code, including closed forks.

### Architecture and stack

Both products are built on React 19 and TypeScript, with an SVG canvas for editing. The web app is bundled with Vite 7 as a PWA (offline mode, auto-update). The VS Code extension reuses the same UI in a Webview: the Extension Host manages project files and automatically registers the MCP server — a local stdio process on the MCP TypeScript SDK v2, with Zod schemas at the input boundaries; Node 24 bundles are built with esbuild. All product logic (document, geometry, diagram/JSON/prompt generators, proposal and review format) lives in `packages/core` — a package free of React, DOM and Node dependencies. The UI is localized into Russian and English and follows the system language.

`packages/core` and `packages/editor-ui` are designed for embedding into your own product: the core is platform-pure, and the host adapter absorbs browser/VS Code differences. Dependency licenses are in [NOTICE.md](./NOTICE.md), third-party assets in [CREDITS.md](./CREDITS.md).

The project is a pnpm workspace with a shared core and two independent modules:

- [`packages/core/`](./packages/core/) — domain core (document, geometry, output generators, proposal format); free of React, DOM and Node dependencies;
- [`packages/editor-ui/`](./packages/editor-ui/) — shared React UI and the platform abstraction (browser/VS Code);
- [`web/`](./web/) — browser app/PWA;
- [`vscode-extension/`](./vscode-extension/) — VS Code extension: Webview, Extension Host and the MCP server.

Dependencies: Node.js 24+ and pnpm 11:

```bash
pnpm install --frozen-lockfile
pnpm --filter @wireframeprompter/web dev        # web app
pnpm --filter wireframeprompter dev             # extension
```

## License

[MIT](./LICENSE).

## Afterword

Project website: [wireframeprompter.kovss.com](https://wireframeprompter.kovss.com)

Documentation: [docs](https://wireframeprompter.kovss.com/docs.html)

Release history: [changelog](https://wireframeprompter.kovss.com/changelog.html)

My other projects are not publicly available, but you can see them on [kovss.com](https://kovss.com). For any questions, write to [i@kovss.com](mailto:i@kovss.com).

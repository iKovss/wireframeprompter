# WireFramePrompter — wireframes and AI review

[Русская версия описания](https://github.com/iKovss/wireframeprompter/blob/main/vscode-extension/README.ru.md)

Get the UI you expect from AI — without endless rounds of repeated explanations.

The extension automatically generates structured prompts for AI agents with a precise description of the page UI layout, based on simple wireframes you draw with primitives in the editor window. This lets you define the relative placement of page objects and the stacking order of layers. You can either sketch the mere arrangement of elements without binding them to sizes, or build a layout with exact dimensions (the precision depends on the selected grid step). The extension also gives the agent tools to visualize the layout variants it proposes, so you can visually evaluate them and agree on which one should be implemented in code.

A visual wireframe builder for VS Code. It works in two directions:

- **layout → prompt:** the drawn wireframe is turned into a Unicode/ASCII diagram, precise geometry JSON, and a ready-to-use prompt for any LLM;
- **AI → proposals → review → implementation:** the agent creates layout variants via MCP, you visually compare and approve them, and only then the agent receives the final geometry for implementation.

Project website: [wireframeprompter.kovss.com](https://wireframeprompter.kovss.com)

The app itself never calls AI, generates no HTML, and sends no layouts to external services. MCP runs as a local stdio process inside the current workspace.

![Wireframe editor in dark and light themes](https://raw.githubusercontent.com/iKovss/wireframeprompter/main/vscode-extension/images/workflow-editor.png)

![Generated prompt and Layout JSON](https://raw.githubusercontent.com/iKovss/wireframeprompter/main/vscode-extension/images/workflow-prompt.png)

## Editor features

- new-layout presets: canvas size 1920×1080, 1440×900, 1366×768, or 960×640;
- default grid step and sheet background settings (theme, light, dark, or gray);
- component color coding with a pastel palette for rectangles, squares, and buttons;
- automatic switch back to the cursor after drawing and right-click repeat for the last tool;
- workspace documents panel: switch between `.wireframeprompter/` project files and see the current file;
- right-click context menus: object actions (comment, layer order, lock, delete) or tool selection while a drawing tool is active;
- tools: select, rectangle (square with `Alt`), text, button, line, pan (including hold-`Space` panning);
- 5/10/20/40 pt grid, snapping, and snap bypass with `Alt`;
- single and multi selection, marquee selection;
- moving, resizing via eight handles, proportions kept with `Shift`;
- element label, multi-line comment, and semantic role — all included in the JSON for the agent;
- element locking, layer ordering, copy, paste, duplicate;
- undo/redo, 35–300% zoom, autosave to the workspace;
- light and dark themes; UI and prompt language follow the system locale (Russian/English);
- syntax highlighting in the ready prompt, manual prompt overrides, `.txt`/`.md` download, copy, and insert into chat or the active editor.

## Commands

- **WFP: Open designer** — open the editor in a separate tab;
- **WFP: Toggle opening designer on startup** — optionally open the designer when VS Code starts; off by default, change takes effect on the next launch;
- **WFP: Create layout** — start a new project;
- **WFP: Copy the ready prompt** — put the result on the system clipboard;
- **WFP: Insert prompt into the active editor** — insert the result into the last active text editor;
- **WFP: Insert layout into chat** — pass the prompt to the current VS Code agent session without sending it;
- **WFP: Export project** — save `.wireframeprompter.json` to a location of your choice;
- **WFP: Open layout proposals** — show the latest MCP review request or up to four recent proposals.

Projects are autosaved to `.wireframeprompter/` inside the first workspace folder and restored when the designer is reopened. Autosave requires an open workspace; exporting via the dialog works without one.

## AI proposal review via MCP

The extension automatically registers the **"WireFramePrompter: layout proposals"** MCP server and passes it the first workspace folder path. No additional setup is required.

A typical conversation with an agent:

> Create three page alternatives with `create_layout_proposal`, compare them with `compare_layout_proposals`, and show them to me with `present_layout_proposals`. Do not write any code until I accept one variant.

How it works:

1. The agent creates one or more coordinate-based variants; each is saved as `.wireframeprompter/proposals/<id>.wireframeprompter-proposal.json`.
2. `present_layout_proposals` moves the selected variants to `in_review` and writes `.wireframeprompter/review-request.json`.
3. The extension detects the request and opens the visual review.
4. You compare the SVG preview, Unicode, and JSON, then choose **"Accept layout"** or **"Request changes"** and leave a comment.
5. The agent reads the decision via `get_layout_review` and sends a new revision if needed.
6. Only on `accepted` does the `prepare_layout_implementation` tool return the final prompt, diagram, and precise JSON. Until then, implementation is blocked.

Only a human can make the decision in the UI: there is no MCP tool for the agent to approve a variant on its own. The `expectedRevision` field protects against overwriting a newer revision.

### MCP tools

| Tool | Purpose |
|---|---|
| `create_layout_proposal` | Create a proposal, save the document, get its id, diagram, and JSON. |
| `update_layout_proposal` | Change the description or geometry; new geometry resets the previous decision. |
| `list_layout_proposals` | Get a compact list with `groupId` and `status` filters. |
| `get_layout_proposal` | Get the full document and representations of the selected variant. |
| `compare_layout_proposals` | Compare 2–4 variants and their differences. |
| `present_layout_proposals` | Send 1–4 variants to the user's visual review. |
| `get_layout_review` | Check the status, revision, and user comment. |
| `prepare_layout_implementation` | Get implementation materials only for an accepted variant. |

All tools return a text fallback and `structuredContent`. The `wireframeprompter://proposals` resource contains a JSON list of proposals.

### Connecting MCP manually

For an MCP-compatible client without the extension, use `dist-extension/mcp-server.cjs` from the installed extension:

```json
{
  "mcpServers": {
    "wireframeprompter": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/dist-extension/mcp-server.cjs"],
      "env": {
        "WIREFRAMEPROMPTER_WORKSPACE": "/absolute/path/to/workspace"
      }
    }
  }
}
```

`WIREFRAMEPROMPTER_WORKSPACE` is required and must be an absolute path.

## Output formats

- **Diagram:** Unicode (`┌`, `─`, `┼`) or ASCII (`+`, `-`, `|`).
- **Geometry JSON:** `wfp-layout` v1 format — base viewport, elements with `bounds`, `zIndex`, `role`, `label`, and `comment`. The origin is the top-left corner; units are document points.
- **Prompt:** requires implementation in the current project's stack and explains requirement priorities, `role`/`label`/`comment` semantics, and meaningful responsiveness. The language follows the system locale. The prompt can be edited manually before copying.

Projects are saved as `.wireframeprompter.json` (`wireframeprompter-layout` v1 format), proposals as `.wireframeprompter-proposal.json` (`wireframeprompter-layout-proposal` v1 format). Element types: `rectangle`, `square`, `line`, `text`; a line has an end point `x2`/`y2`.

## Requirements

- VS Code 1.146 or newer — the MCP registration API is used;
- an open workspace folder — for autosave and proposal handling.

## Privacy

No cloud sync, no remote backend, no external credentials: layouts and proposals are stored locally in the workspace, and MCP is a local stdio process, not a network service.

MCP Rush gives the MCP server an **A** grade in its independent security assessment. See the [MCP Rush listing](https://mcprush.com/to/wireframeprompter-mcp?ref=badge):

[![WireFramePrompter MCP server security assessment](https://mcprush.com/badge/wireframeprompter-mcp/card.png)](https://mcprush.com/to/wireframeprompter-mcp?ref=badge)

## Release notes

- **0.3.2** — documentation only (no code or feature changes): README images and changelog links now use absolute URLs so they render on both VS Code Marketplace and Open VSX.
- **0.3.1** — the designer tab no longer opens automatically at startup (toggle with **WFP: Toggle opening designer on startup**).
- **0.3.0** — right-click context menus for objects and active drawing tools.

Full release history: [CHANGELOG.md](https://github.com/iKovss/wireframeprompter/blob/main/vscode-extension/CHANGELOG.md) · [GitHub Releases](https://github.com/iKovss/wireframeprompter/releases)

## License

[MIT License](https://opensource.org/license/mit). See the `LICENSE` file.

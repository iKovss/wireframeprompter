# Settings

**English | [Русский](./SETTINGS.ru.md)**

Editor and document settings are available in both the web app and the VS Code extension; MCP server configuration applies to standalone clients.

## Editor settings

Open the gear icon in the header. The settings apply to the editor and to new documents.

| Setting | Values | What it does |
| --- | --- | --- |
| Default canvas size | 1920×1080, 1440×900, 1366×768, 960×640 presets | Initial document size for new layouts |
| Default grid step | number, pt | Grid step for new documents |
| Editor background | theme / light / dark / gray | Sheet color behind the layout |
| Color coding | on / off | Each block (rectangle, square, button) gets its own pastel background |
| Auto-select after drawing | on / off | Switch back to the cursor tool when an action completes |
| Right-click repeats tool | on / off | Right-click re-invokes the last drawing tool |

## Document settings

The Inspector panel (right side, "Layout") configures the current document: name, width × height, grid step, grid visibility and the "Require responsive layout" flag, which is included in the generated prompt and JSON.

## MCP server

The server is a local stdio process; it has a single required setting:

| Environment variable | Required | Meaning |
| --- | --- | --- |
| `WIREFRAMEPROMPTER_WORKSPACE` | yes | Absolute path to the workspace directory. Proposals are stored in `<workspace>/.wireframeprompter/proposals/`, the review request — in `<workspace>/.wireframeprompter/review-request.json` |

With the VS Code extension the server is registered automatically. For a standalone MCP client, add it manually:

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

The server is also distributed as an MCP Bundle (`.mcpb`) from the official MCP Registry — clients that support bundles install it in one click and ask for the workspace folder at setup.

## Data storage

- **VS Code extension** — layouts in `<workspace>/.wireframeprompter/`, documents panel state in VS Code workspace storage;
- **Web app** — everything in browser localStorage (`wireframeprompter.autosave.v1`, `wireframeprompter.editor-settings.v2`, `wireframeprompter.theme`); clearing browser data removes projects permanently.

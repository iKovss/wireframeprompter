# Security Policy

## Local-first model

WireFramePrompter is a local-first project: no cloud services, no accounts, no telemetry.

- The web app keeps documents in `localStorage` and exports files through the browser.
- The MCP server is a local stdio process; it never opens network ports and never sends layouts anywhere.
- The VS Code extension writes only inside the workspace (`.wireframeprompter/`) and the extension's own storage.

The main security surface is the parsing of imported JSON documents and MCP tool inputs (guarded by Zod schemas), the Webview CSP (`localResourceRoots`, no remote resources), and file path validation in the extension and MCP server. Do not weaken these checks without a strong reason.

## Supported versions

Security fixes are applied to the latest releases only:

| Component         | Source of truth                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web app           | latest `webapp-v*` [release](https://github.com/iKovss/wireframeprompter/releases)                                                                           |
| VS Code extension | latest version on the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=KOVSS.wireframeprompter) / [Open VSX](https://open-vsx.org/) |
| MCP server        | latest `mcp-v*` [release](https://github.com/iKovss/wireframeprompter/releases)                                                                              |

## Reporting a vulnerability

Please report vulnerabilities **privately** to [i@kovss.com](mailto:i@kovss.com) — do not open a public issue.

Include in your report:

- a description of the vulnerability and its impact;
- steps to reproduce (or a proof of concept);
- affected component and version, if known.

You can expect an acknowledgment within a few days. Once a fix is released, the reporter will be credited (unless they prefer to stay anonymous).

We appreciate responsible disclosure and will not take legal action against good-faith security research.

# Architecture implementation index

> Historical baseline: these artifacts describe the repository before the web/VS Code split. Source paths and package-layout observations may be stale; use the current code and root `README.md` for the implemented structure.

## Implementation Guide

**This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.**

Artifact paths are relative to `.github/modernize/rearchitecture/artifacts/`.

### Global artifacts

- `project-structure.md`
  - Who reads: all design and implementation workers.
  - Use for: current repository/package layout, runtime entry points, layer counts, and current coupling.
- `tech-stack.md`
  - Who reads: all implementation workers.
  - Use for: existing runtime, framework, dependency, and build constraints only.
- `data-model.md`
  - Who reads: workers touching layout/proposal persistence or exported formats.
  - Use for: persisted document, proposal, review-request, and generated-layout shapes.
- `unit_graph.yaml`
  - Who reads: all implementation workers.
  - Use for: externally triggerable units, dependencies, and shared-module references.
  - How to consume: select the assigned `units[].name`; source files shared across units are represented in `shared_modules.yaml` to preserve unique source anchors.
- `migration_boundary.yaml`
  - Who reads: all implementation workers.
  - Use for: requested independent product boundaries and migration scope.
  - How to consume: move/restructure only files required by the two package roots; preserve `copy_as_is` behavior and do not infer rewrite scope from `source_anchors`.
- `wire_contracts.yaml`
  - Who reads: workers touching the MCP API, serialized files, or generated layout output.
  - Use for: MCP tool/resource input-output contracts and the project/proposal/review file formats.
  - How to consume: filter `contracts` by assigned `unit`, plus `unit: global`.
- `shared_modules.yaml`
  - Who reads: all workers splitting product/runtime ownership.
  - Use for: shared domain, generator, UI, host, MCP, persistence, and extension registration modules.
  - How to consume: filter `modules` by `used_by_units`; each unit's `shared_refs[].used_fields` is the whitelist for that unit.
- `cross_unit_state.yaml`
  - Who reads: workers moving MCP persistence or the VS Code review bridge.
  - Use for: proposal and review-request file flows between MCP and extension.
  - How to consume: select flows whose `writer.unit` or `reader.unit` matches the assigned unit.
- `seams.yaml`
  - Not produced: no runtime side is declared frozen during this analysis. The requested web/extension package separation is captured in `migration_boundary.yaml`; it is not a partial migration against a frozen runtime.

### Required package boundary outcome

The user-required product roots are distinct filesystem subdirectories, each with its own package manifest and release version:

```text
<repository>/
├── web/                 # independently versioned browser/PWA product
├── vscode-extension/    # independently versioned VS Code extension
└── <shared code location is a design decision>
```

The current UI and domain code are shared across browser and Webview runtimes. Decide in the design phase whether shared domain logic and/or editor UI is an internal workspace package or product-owned code. Do not let one product's version field be the source of truth for the other's version. The web deployment target and publication mechanism are not present in the current repository and are not assumed here.

### Unit implementation guides

Every listed unit has its own `behavior.yaml`, `bindings.yaml`, and `unit_decomposition.yaml`. Read those files before editing; decomposition candidates are advisory only (`commit: false`).

| Unit | External trigger | Required per-unit artifacts |
|---|---|---|
| `browser-editor` | Browser page `/` | `units/browser-editor/behavior.yaml`; `units/browser-editor/bindings.yaml`; `units/browser-editor/unit_decomposition.yaml` |
| `vscode-webview` | VS Code Webview `wireframeprompterDesigner` | `units/vscode-webview/behavior.yaml`; `units/vscode-webview/bindings.yaml`; `units/vscode-webview/unit_decomposition.yaml` |
| `vscode-extension-activation` | VS Code `onStartupFinished` and contributed command activation | `units/vscode-extension-activation/behavior.yaml`; `units/vscode-extension-activation/bindings.yaml`; `units/vscode-extension-activation/unit_decomposition.yaml` |
| `vscode-open` | Command `wfp.open` | `units/vscode-open/behavior.yaml`; `units/vscode-open/bindings.yaml`; `units/vscode-open/unit_decomposition.yaml` |
| `vscode-new` | Command `wfp.new` | `units/vscode-new/behavior.yaml`; `units/vscode-new/bindings.yaml`; `units/vscode-new/unit_decomposition.yaml` |
| `vscode-copy-prompt` | Command `wfp.copyPrompt` | `units/vscode-copy-prompt/behavior.yaml`; `units/vscode-copy-prompt/bindings.yaml`; `units/vscode-copy-prompt/unit_decomposition.yaml` |
| `vscode-insert-prompt` | Command `wfp.insertPrompt` | `units/vscode-insert-prompt/behavior.yaml`; `units/vscode-insert-prompt/bindings.yaml`; `units/vscode-insert-prompt/unit_decomposition.yaml` |
| `vscode-insert-chat` | Command `wfp.insertChat` | `units/vscode-insert-chat/behavior.yaml`; `units/vscode-insert-chat/bindings.yaml`; `units/vscode-insert-chat/unit_decomposition.yaml` |
| `vscode-export-project` | Command `wfp.exportProject` | `units/vscode-export-project/behavior.yaml`; `units/vscode-export-project/bindings.yaml`; `units/vscode-export-project/unit_decomposition.yaml` |
| `vscode-review-proposals` | Command `wfp.reviewProposals` | `units/vscode-review-proposals/behavior.yaml`; `units/vscode-review-proposals/bindings.yaml`; `units/vscode-review-proposals/unit_decomposition.yaml` |
| `vscode-mcp-provider` | VS Code MCP definition provider | `units/vscode-mcp-provider/behavior.yaml`; `units/vscode-mcp-provider/bindings.yaml`; `units/vscode-mcp-provider/unit_decomposition.yaml` |
| `vscode-review-request-watch` | Workspace review-request file create/change | `units/vscode-review-request-watch/behavior.yaml`; `units/vscode-review-request-watch/bindings.yaml`; `units/vscode-review-request-watch/unit_decomposition.yaml` |
| `mcp-create-proposal` | MCP tool `create_layout_proposal` | `units/mcp-create-proposal/behavior.yaml`; `units/mcp-create-proposal/bindings.yaml`; `units/mcp-create-proposal/unit_decomposition.yaml` |
| `mcp-update-proposal` | MCP tool `update_layout_proposal` | `units/mcp-update-proposal/behavior.yaml`; `units/mcp-update-proposal/bindings.yaml`; `units/mcp-update-proposal/unit_decomposition.yaml` |
| `mcp-list-proposals` | MCP tool `list_layout_proposals` | `units/mcp-list-proposals/behavior.yaml`; `units/mcp-list-proposals/bindings.yaml`; `units/mcp-list-proposals/unit_decomposition.yaml` |
| `mcp-get-proposal` | MCP tool `get_layout_proposal` | `units/mcp-get-proposal/behavior.yaml`; `units/mcp-get-proposal/bindings.yaml`; `units/mcp-get-proposal/unit_decomposition.yaml` |
| `mcp-compare-proposals` | MCP tool `compare_layout_proposals` | `units/mcp-compare-proposals/behavior.yaml`; `units/mcp-compare-proposals/bindings.yaml`; `units/mcp-compare-proposals/unit_decomposition.yaml` |
| `mcp-present-proposals` | MCP tool `present_layout_proposals` | `units/mcp-present-proposals/behavior.yaml`; `units/mcp-present-proposals/bindings.yaml`; `units/mcp-present-proposals/unit_decomposition.yaml` |
| `mcp-get-review` | MCP tool `get_layout_review` | `units/mcp-get-review/behavior.yaml`; `units/mcp-get-review/bindings.yaml`; `units/mcp-get-review/unit_decomposition.yaml` |
| `mcp-prepare-implementation` | MCP tool `prepare_layout_implementation` | `units/mcp-prepare-implementation/behavior.yaml`; `units/mcp-prepare-implementation/bindings.yaml`; `units/mcp-prepare-implementation/unit_decomposition.yaml` |
| `mcp-list-proposals-resource` | MCP resource `wireframeprompter://proposals` | `units/mcp-list-proposals-resource/behavior.yaml`; `units/mcp-list-proposals-resource/bindings.yaml`; `units/mcp-list-proposals-resource/unit_decomposition.yaml` |
| `mcp-stdio-runtime` | Node stdio process launched by VS Code or an MCP client | `units/mcp-stdio-runtime/behavior.yaml`; `units/mcp-stdio-runtime/bindings.yaml`; `units/mcp-stdio-runtime/unit_decomposition.yaml` |

### How to filter shared contracts

- Read `wire_contracts.yaml` rows where `unit` equals your assigned unit or `global`.
- Read `shared_modules.yaml` rows where `used_by_units` contains your unit; only fields listed in its `shared_refs` are in scope.
- Read `cross_unit_state.yaml` flows where `writer.unit` or `reader.unit` equals your unit.
- Check dependencies in `unit_graph.yaml`; preserve the MCP proposal file, review-request file, and human-acceptance gate contracts across product roots.

### Required completion evidence

Before reporting implementation complete, provide:

- The exact architecture artifacts read for the assigned unit.
- The behavior/bindings marked `must_preserve` or `must_appear_in_target` that were implemented, plus any unresolved contracts.
- Evidence that the web and extension package roots are physically distinct and each carries an independently editable version.
- Evidence that each product builds/packages without running the other product's release/package command.
- Tests/build/runtime evidence for changed product units and an interoperability check for shared project/proposal/review formats.

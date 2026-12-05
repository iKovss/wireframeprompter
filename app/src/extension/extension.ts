import * as vscode from 'vscode'
import { createDocument, generatePrompt, serializeDocument } from '../core'
import { ProposalStore } from '../mcp/store'
import { insertIntoEditor, trackTextEditor } from './editor'
import { WireFramePrompterPanel } from './WireFramePrompterPanel'
import { encoder, safeFilename, workspaceRoot } from './workspace'

async function openRequestedReview(context: vscode.ExtensionContext): Promise<void> {
  const root = workspaceRoot()
  if (!root) return
  const store = new ProposalStore(root.fsPath)
  const request = await store.readReviewRequest()
  await WireFramePrompterPanel.showProposals(context, request?.proposalIds, request?.note ?? '')
}

function registerMcpProvider(context: vscode.ExtensionContext): void {
  context.subscriptions.push(vscode.lm.registerMcpServerDefinitionProvider('wireframeprompter.proposals', {
    provideMcpServerDefinitions: () => {
      const root = workspaceRoot()
      if (!root) return []
      const definition = new vscode.McpStdioServerDefinition(
        'WireFramePrompter: предложения макетов',
        process.execPath,
        [context.asAbsolutePath('dist-extension/mcp-server.cjs')],
        {
          WIREFRAMEPROMPTER_WORKSPACE: root.fsPath,
          ELECTRON_RUN_AS_NODE: '1',
        },
        String(context.extension.packageJSON.version),
      )
      definition.cwd = root
      return [definition]
    },
  }))
}

export function activate(context: vscode.ExtensionContext): void {
  registerMcpProvider(context)
  const reviewWatcher = vscode.workspace.createFileSystemWatcher('**/.wireframeprompter/review-request.json')
  let reviewTimer: ReturnType<typeof setTimeout> | undefined
  const scheduleReview = () => {
    if (reviewTimer) clearTimeout(reviewTimer)
    reviewTimer = setTimeout(() => {
      void openRequestedReview(context).catch((error: unknown) => {
        void vscode.window.showErrorMessage(`WireFramePrompter: ${error instanceof Error ? error.message : 'не удалось открыть ревью'}`)
      })
    }, 120)
  }
  context.subscriptions.push(
    reviewWatcher,
    reviewWatcher.onDidCreate(scheduleReview),
    reviewWatcher.onDidChange(scheduleReview),
    { dispose: () => { if (reviewTimer) clearTimeout(reviewTimer) } },
    vscode.commands.registerCommand('wireframeprompter.reviewProposals', async () => {
      await openRequestedReview(context)
    }),
    vscode.window.onDidChangeActiveTextEditor(trackTextEditor),
    vscode.commands.registerCommand('wireframeprompter.open', () => {
      WireFramePrompterPanel.createOrShow(context)
    }),
    vscode.commands.registerCommand('wireframeprompter.new', () => {
      WireFramePrompterPanel.createOrShow(context, createDocument())
    }),
    vscode.commands.registerCommand('wireframeprompter.copyPrompt', async () => {
      const panel = WireFramePrompterPanel.createOrShow(context)
      const document = WireFramePrompterPanel.activeDocument()
      if (!document) return
      await vscode.env.clipboard.writeText(generatePrompt(document))
      void vscode.window.showInformationMessage('WireFramePrompter: готовый промпт скопирован.')
      return panel
    }),
    vscode.commands.registerCommand('wireframeprompter.insertPrompt', async () => {
      WireFramePrompterPanel.createOrShow(context)
      const document = WireFramePrompterPanel.activeDocument()
      if (!document) return
      await insertIntoEditor(generatePrompt(document))
    }),
    vscode.commands.registerCommand('wireframeprompter.exportProject', async () => {
      const document = WireFramePrompterPanel.activeDocument() ?? createDocument()
      const root = workspaceRoot()
      const target = await vscode.window.showSaveDialog({
        defaultUri: root ? vscode.Uri.joinPath(root, `${safeFilename(document.name)}.wireframeprompter.json`) : undefined,
        filters: { 'Проект WireFramePrompter': ['json'] },
      })
      if (target) await vscode.workspace.fs.writeFile(target, encoder.encode(serializeDocument(document)))
    }),
  )
}

export function deactivate(): void {}

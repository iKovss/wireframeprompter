import * as vscode from 'vscode'
import { readFileSync } from 'node:fs'
import {
  createDocument,
  decideProposal,
  generatePrompt,
  parseDocument,
  parseProposal,
  serializeDocument,
  serializeProposal,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
} from '../core'
import { ProposalStore } from '../mcp/store'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function safeFilename(value: string): string {
  const normalized = value.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-')
  return normalized.slice(0, 80) || 'макет'
}

function workspaceRoot(): vscode.Uri | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri
}

function proposalStore(): ProposalStore {
  const root = workspaceRoot()
  if (!root) throw new Error('Откройте папку workspace, чтобы работать с предложениями макетов.')
  return new ProposalStore(root.fsPath)
}

async function writeProject(document: LayoutDocument, explicit: boolean): Promise<vscode.Uri> {
  const root = workspaceRoot()
  if (!root) throw new Error('Откройте папку workspace, чтобы сохранить проект.')
  const directory = vscode.Uri.joinPath(root, '.wireframeprompter')
  await vscode.workspace.fs.createDirectory(directory)
  const target = vscode.Uri.joinPath(directory, `${safeFilename(document.name)}.wireframeprompter.json`)
  await vscode.workspace.fs.writeFile(target, encoder.encode(serializeDocument(document)))
  if (explicit) void vscode.window.setStatusBarMessage(`WireFramePrompter: ${target.fsPath}`, 3000)
  return target
}

class WireFramePrompterPanel {
  static current: WireFramePrompterPanel | undefined
  private document: LayoutDocument
  private lastProjectUri: vscode.Uri | undefined
  private webviewReady = false
  private pendingReview: { proposals: LayoutProposal[]; note: string } | undefined

  constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly context: vscode.ExtensionContext,
    document?: LayoutDocument,
  ) {
    this.document = document ?? createDocument()
    this.panel.webview.html = this.getHtml()
    this.panel.onDidDispose(() => {
      if (WireFramePrompterPanel.current === this) WireFramePrompterPanel.current = undefined
    })
    this.panel.webview.onDidReceiveMessage((message) => {
      void this.handleMessage(message).catch((error: unknown) => {
        this.notice(error instanceof Error ? error.message : 'Не удалось выполнить операцию.', 'error')
      })
    })
  }

  static createOrShow(context: vscode.ExtensionContext, document?: LayoutDocument): WireFramePrompterPanel {
    if (WireFramePrompterPanel.current) {
      WireFramePrompterPanel.current.panel.reveal(vscode.ViewColumn.Active)
      if (document) WireFramePrompterPanel.current.setDocument(document)
      return WireFramePrompterPanel.current
    }
    const panel = vscode.window.createWebviewPanel(
      'wireframeprompterDesigner',
      'WireFramePrompter · Конструктор',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'dist')],
      },
    )
    WireFramePrompterPanel.current = new WireFramePrompterPanel(panel, context, document)
    return WireFramePrompterPanel.current
  }

  static activeDocument(): LayoutDocument | undefined {
    return WireFramePrompterPanel.current?.document
  }

  static async showProposals(context: vscode.ExtensionContext, proposalIds?: string[], note = ''): Promise<void> {
    const store = proposalStore()
    const proposals = proposalIds?.length
      ? await Promise.all(proposalIds.map((id) => store.get(id)))
      : (await store.list()).slice(0, 4)
    if (!proposals.length) {
      void vscode.window.showInformationMessage('WireFramePrompter: в workspace пока нет предложений макетов.')
      return
    }
    const instance = WireFramePrompterPanel.createOrShow(context)
    instance.setProposals(proposals, note)
  }

  setProposals(proposals: LayoutProposal[], note = ''): void {
    this.panel.title = proposals.length > 1 ? 'WireFramePrompter · Сравнение предложений' : `WireFramePrompter · ${proposals[0].title}`
    if (!this.webviewReady) {
      this.pendingReview = { proposals, note }
      return
    }
    void this.panel.webview.postMessage({ type: 'proposalsLoaded', proposals, note })
  }

  setDocument(document: LayoutDocument): void {
    this.document = document
    this.panel.title = `WireFramePrompter · ${document.name}`
    void this.panel.webview.postMessage({ type: 'projectLoaded', document })
  }

  private notice(message: string, tone: 'info' | 'error' = 'info'): void {
    void this.panel.webview.postMessage({ type: 'notice', message, tone })
  }

  private async handleMessage(message: {
    type: string
    document?: LayoutDocument
    content?: string
    extension?: 'txt' | 'md'
    suggestedName?: string
    proposalId?: string
    decision?: ProposalDecision
    comment?: string
    proposal?: LayoutProposal
  }): Promise<void> {
    if (message.type === 'ready') {
      await this.restoreLastProject()
      this.webviewReady = true
      this.panel.webview.postMessage({
        type: 'theme',
        theme: vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Light ? 'light' : 'dark',
      })
      if (this.pendingReview) {
        const pending = this.pendingReview
        this.pendingReview = undefined
        this.setProposals(pending.proposals, pending.note)
      }
      return
    }
    if (message.type === 'loadProposals') {
      const root = workspaceRoot()
      const proposals = root ? (await new ProposalStore(root.fsPath).list()).slice(0, 4) : []
      if (proposals.length) await this.panel.webview.postMessage({ type: 'proposalsLoaded', proposals })
      return
    }
    if ((message.type === 'autosave' || message.type === 'saveProject') && message.document) {
      this.document = message.document
      this.panel.title = `WireFramePrompter · ${message.document.name}`
      try {
        this.lastProjectUri = await writeProject(message.document, message.type === 'saveProject')
        await this.context.workspaceState.update('wireframeprompter.lastProject', this.lastProjectUri.toString())
        if (message.type === 'saveProject') {
          await this.panel.webview.postMessage({ type: 'saved', filePath: this.lastProjectUri.fsPath })
        }
      } catch (error) {
        if (message.type === 'saveProject') throw error
      }
      return
    }
    if (message.type === 'openProject') {
      const files = await vscode.window.showOpenDialog({
        canSelectMany: false,
        defaultUri: workspaceRoot(),
        filters: { 'Проект WireFramePrompter': ['json'] },
        title: 'Открыть проект WireFramePrompter',
      })
      if (!files?.[0]) return
      const source = decoder.decode(await vscode.workspace.fs.readFile(files[0]))
      try {
        this.setDocument(parseDocument(source))
        this.lastProjectUri = files[0]
        await this.context.workspaceState.update('wireframeprompter.lastProject', files[0].toString())
      } catch {
        this.setProposals([parseProposal(source)])
      }
      return
    }
    if (message.type === 'exportProject' && message.document) {
      const root = workspaceRoot()
      const target = await vscode.window.showSaveDialog({
        defaultUri: root
          ? vscode.Uri.joinPath(root, `${safeFilename(message.document.name)}.wireframeprompter.json`)
          : undefined,
        filters: { 'Проект WireFramePrompter': ['json'] },
        title: 'Экспортировать проект',
      })
      if (!target) return
      await vscode.workspace.fs.writeFile(target, encoder.encode(serializeDocument(message.document)))
      this.notice('Проект экспортирован')
      return
    }
    if (message.type === 'exportProposal' && message.proposal) {
      const root = workspaceRoot()
      const target = await vscode.window.showSaveDialog({
        defaultUri: root ? vscode.Uri.joinPath(root, `${safeFilename(message.proposal.title)}.wireframeprompter-proposal.json`) : undefined,
        filters: { 'Предложение WireFramePrompter': ['json'] },
        title: 'Экспортировать предложение макета',
      })
      if (!target) return
      await vscode.workspace.fs.writeFile(target, encoder.encode(serializeProposal(message.proposal)))
      this.notice('Предложение экспортировано')
      return
    }
    if (message.type === 'reviewProposal' && message.proposalId && message.decision) {
      const store = proposalStore()
      const current = await store.get(message.proposalId)
      const updated = decideProposal(current, message.decision, message.comment ?? '')
      await store.save(updated)
      await this.panel.webview.postMessage({ type: 'proposalUpdated', proposal: updated })
      this.notice(updated.status === 'accepted' ? 'Решение сохранено: макет принят' : 'Решение сохранено: нужны правки')
      return
    }
    if (message.type === 'saveOutput' && typeof message.content === 'string') {
      const extension = message.extension === 'md' ? 'md' : 'txt'
      const root = workspaceRoot()
      const target = await vscode.window.showSaveDialog({
        defaultUri: root
          ? vscode.Uri.joinPath(root, `${safeFilename(message.suggestedName ?? 'wireframeprompter-prompt')}.${extension}`)
          : undefined,
        filters: { 'Текстовый файл': [extension] },
        title: 'Сохранить результат',
      })
      if (!target) return
      await vscode.workspace.fs.writeFile(target, encoder.encode(message.content))
      this.notice(`Файл .${extension} сохранён`)
      return
    }
    if (message.type === 'copy' && typeof message.content === 'string') {
      await vscode.env.clipboard.writeText(message.content)
      return
    }
    if (message.type === 'insertPrompt' && typeof message.content === 'string') {
      await insertIntoEditor(message.content)
      await this.panel.webview.postMessage({ type: 'insertDone' })
    }
  }

  private async restoreLastProject(): Promise<void> {
    const saved = this.context.workspaceState.get<string>('wireframeprompter.lastProject')
      ?? this.context.workspaceState.get<string>('karkas.lastProject')
    if (saved) {
      try {
        const uri = vscode.Uri.parse(saved)
        const document = parseDocument(decoder.decode(await vscode.workspace.fs.readFile(uri)))
        this.document = document
        this.lastProjectUri = uri
      } catch {
        await this.context.workspaceState.update('wireframeprompter.lastProject', undefined)
        await this.context.workspaceState.update('karkas.lastProject', undefined)
      }
    }
    await this.panel.webview.postMessage({ type: 'projectLoaded', document: this.document })
  }

  private getHtml(): string {
    const distUri = vscode.Uri.joinPath(this.context.extensionUri, 'dist')
    const indexUri = vscode.Uri.joinPath(distUri, 'index.html')
    let html = decoder.decode(readFileSync(indexUri.fsPath))
    html = html.replace(/(src|href)="([^"]+)"/g, (match, attribute: string, path: string) => {
      if (/^(https?:|data:|#)/.test(path)) return match
      const clean = path.replace(/^\.\//, '').replace(/^\//, '')
      const uri = this.panel.webview.asWebviewUri(vscode.Uri.joinPath(distUri, clean))
      return `${attribute}="${uri}"`
    })
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${this.panel.webview.cspSource} data:; style-src ${this.panel.webview.cspSource} 'unsafe-inline'; font-src ${this.panel.webview.cspSource}; script-src ${this.panel.webview.cspSource}; manifest-src ${this.panel.webview.cspSource}; worker-src ${this.panel.webview.cspSource} blob:;">`
    return html.replace('<head>', `<head>${csp}`)
  }
}

let lastTextEditor: vscode.TextEditor | undefined = vscode.window.activeTextEditor

async function insertIntoEditor(content: string): Promise<void> {
  const editor = vscode.window.activeTextEditor ?? lastTextEditor
  if (!editor) throw new Error('Нет активного текстового редактора для вставки.')
  await editor.edit((editBuilder) => {
    if (editor.selection.isEmpty) editBuilder.insert(editor.selection.active, content)
    else editBuilder.replace(editor.selection, content)
  })
}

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
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) lastTextEditor = editor
    }),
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

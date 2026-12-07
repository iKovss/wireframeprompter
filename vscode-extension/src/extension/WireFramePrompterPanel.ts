import * as vscode from 'vscode'
import { readFileSync } from 'node:fs'
import {
  createDocument,
  decideProposal,
  parseDocument,
  parseProposal,
  serializeDocument,
  serializeProposal,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
} from '@wireframeprompter/core'
import { ProposalStore } from '../mcp/store'
import { insertIntoChat, insertIntoEditor } from './editor'
import { decoder, encoder, proposalStore, safeFilename, workspaceRoot, writeProject } from './workspace'

export class WireFramePrompterPanel {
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
    if (message.type === 'insertChat' && typeof message.content === 'string') {
      await insertIntoChat(message.content)
      this.notice('Макет вставлен в чат без отправки')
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

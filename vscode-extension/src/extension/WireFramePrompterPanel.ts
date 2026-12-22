import * as vscode from 'vscode';
import {
  createDocument,
  parseDocument,
  type LayoutDocument,
  type LayoutProposal,
} from '@wireframeprompter/core';
import { l } from './locale';
import { decoder, listProjects, proposalStore } from './workspace';
import { buildPanelHtml } from './panelHtml';
import {
  handlePanelMessage,
  type PanelMessage,
  type PanelMessageHost,
} from './panelMessages';

export class WireFramePrompterPanel implements PanelMessageHost {
  static current: WireFramePrompterPanel | undefined;
  document: LayoutDocument;
  lastProjectUri: vscode.Uri | undefined;
  webviewReady = false;
  pendingReview: { proposals: LayoutProposal[]; note: string } | undefined;

  constructor(
    readonly panel: vscode.WebviewPanel,
    readonly context: vscode.ExtensionContext,
    document?: LayoutDocument,
  ) {
    this.document = document ?? createDocument(l('Новый макет', 'New layout'));
    this.panel.webview.html = buildPanelHtml(
      this.panel.webview,
      context.extensionUri,
    );
    this.panel.onDidDispose(() => {
      if (WireFramePrompterPanel.current === this)
        WireFramePrompterPanel.current = undefined;
    });
    this.panel.webview.onDidReceiveMessage((message: PanelMessage) => {
      void this.handleMessage(message).catch((error: unknown) => {
        this.notice(
          error instanceof Error
            ? error.message
            : l('Не удалось выполнить операцию.', 'The operation failed.'),
          'error',
        );
      });
    });
  }

  get webview(): vscode.Webview {
    return this.panel.webview;
  }

  static createOrShow(
    context: vscode.ExtensionContext,
    document?: LayoutDocument,
  ): WireFramePrompterPanel {
    if (WireFramePrompterPanel.current) {
      WireFramePrompterPanel.current.panel.reveal(vscode.ViewColumn.Active);
      if (document) WireFramePrompterPanel.current.setDocument(document);
      return WireFramePrompterPanel.current;
    }
    const panel = vscode.window.createWebviewPanel(
      'wireframeprompterDesigner',
      'WireFramePrompter · ' + l('Конструктор', 'Designer'),
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'dist')],
      },
    );
    panel.iconPath = vscode.Uri.joinPath(
      context.extensionUri,
      'assets',
      'icon.png',
    );
    WireFramePrompterPanel.current = new WireFramePrompterPanel(
      panel,
      context,
      document,
    );
    return WireFramePrompterPanel.current;
  }

  static activeDocument(): LayoutDocument | undefined {
    return WireFramePrompterPanel.current?.document;
  }

  static async showProposals(
    context: vscode.ExtensionContext,
    proposalIds?: string[],
    note = '',
  ): Promise<void> {
    const store = proposalStore();
    const proposals = proposalIds?.length
      ? await Promise.all(proposalIds.map((id) => store.get(id)))
      : (await store.list()).slice(0, 4);
    if (!proposals.length) {
      void vscode.window.showInformationMessage(
        l(
          'WireFramePrompter: в workspace пока нет предложений макетов.',
          'WireFramePrompter: there are no layout proposals in the workspace yet.',
        ),
      );
      return;
    }
    const instance = WireFramePrompterPanel.createOrShow(context);
    instance.setProposals(proposals, note);
  }

  setProposals(proposals: LayoutProposal[], note = ''): void {
    this.panel.title =
      proposals.length > 1
        ? l(
            'WireFramePrompter · Сравнение предложений',
            'WireFramePrompter · Compare proposals',
          )
        : `WireFramePrompter · ${proposals[0].title}`;
    if (!this.webviewReady) {
      this.pendingReview = { proposals, note };
      return;
    }
    void this.panel.webview.postMessage({
      type: 'proposalsLoaded',
      proposals,
      note,
    });
  }

  setDocument(document: LayoutDocument): void {
    this.document = document;
    this.setDocumentTitle(document.name);
    void this.panel.webview.postMessage({ type: 'projectLoaded', document });
    void this.sendProjects();
  }

  setDocumentTitle(name: string): void {
    this.panel.title = `WireFramePrompter · ${name}`;
  }

  notice(message: string, tone: 'info' | 'error' = 'info'): void {
    void this.panel.webview.postMessage({ type: 'notice', message, tone });
  }

  async sendProjects(): Promise<void> {
    const { projects, currentFileName } = await listProjects(
      this.lastProjectUri,
    );
    await this.panel.webview.postMessage({
      type: 'projectsListed',
      projects,
      currentFileName,
    });
  }

  async restoreLastProject(): Promise<void> {
    const saved =
      this.context.workspaceState.get<string>(
        'wireframeprompter.lastProject',
      ) ?? this.context.workspaceState.get<string>('karkas.lastProject');
    if (saved) {
      try {
        const uri = vscode.Uri.parse(saved);
        const document = parseDocument(
          decoder.decode(await vscode.workspace.fs.readFile(uri)),
        );
        this.document = document;
        this.lastProjectUri = uri;
      } catch {
        await this.context.workspaceState.update(
          'wireframeprompter.lastProject',
          undefined,
        );
        await this.context.workspaceState.update(
          'karkas.lastProject',
          undefined,
        );
      }
    }
    await this.panel.webview.postMessage({
      type: 'projectLoaded',
      document: this.document,
    });
  }

  private async handleMessage(message: PanelMessage): Promise<void> {
    await handlePanelMessage(this, message);
  }
}

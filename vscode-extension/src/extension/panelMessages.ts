import * as vscode from 'vscode';
import {
  decideProposal,
  parseDocument,
  parseProposal,
  serializeDocument,
  serializeProposal,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
} from '@wireframeprompter/core';
import { ProposalStore } from '../mcp/store';
import { insertIntoChat, insertIntoEditor } from './editor';
import { l } from './locale';
import {
  decoder,
  encoder,
  proposalStore,
  safeFilename,
  workspaceRoot,
  writeProject,
} from './workspace';

export interface PanelMessage {
  type: string;
  document?: LayoutDocument;
  content?: string;
  extension?: 'txt' | 'md';
  suggestedName?: string;
  fileName?: string;
  proposalId?: string;
  decision?: ProposalDecision;
  comment?: string;
  proposal?: LayoutProposal;
}

export interface PanelMessageHost {
  readonly context: vscode.ExtensionContext;
  readonly webview: vscode.Webview;
  document: LayoutDocument;
  lastProjectUri: vscode.Uri | undefined;
  webviewReady: boolean;
  pendingReview: { proposals: LayoutProposal[]; note: string } | undefined;
  setDocument(document: LayoutDocument): void;
  setDocumentTitle(name: string): void;
  setProposals(proposals: LayoutProposal[], note?: string): void;
  notice(message: string, tone?: 'info' | 'error'): void;
  sendProjects(): Promise<void>;
  restoreLastProject(): Promise<void>;
}

export async function handlePanelMessage(
  host: PanelMessageHost,
  message: PanelMessage,
): Promise<void> {
  if (message.type === 'ready') {
    await host.restoreLastProject();
    host.webviewReady = true;
    host.webview.postMessage({
      type: 'theme',
      theme:
        vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Light
          ? 'light'
          : 'dark',
    });
    await host.sendProjects();
    if (host.pendingReview) {
      const pending = host.pendingReview;
      host.pendingReview = undefined;
      host.setProposals(pending.proposals, pending.note);
    }
    return;
  }
  if (message.type === 'listProjects') {
    await host.sendProjects();
    return;
  }
  if (
    message.type === 'openProjectFile' &&
    typeof message.fileName === 'string'
  ) {
    const root = workspaceRoot();
    if (!root) return;
    const target = vscode.Uri.joinPath(
      root,
      '.wireframeprompter',
      message.fileName,
    );
    try {
      const source = decoder.decode(await vscode.workspace.fs.readFile(target));
      host.setDocument(parseDocument(source));
      host.lastProjectUri = target;
      await host.context.workspaceState.update(
        'wireframeprompter.lastProject',
        target.toString(),
      );
      await host.sendProjects();
    } catch {
      host.notice(
        l('Не удалось открыть документ.', 'Failed to open the document.'),
        'error',
      );
    }
    return;
  }
  if (message.type === 'loadProposals') {
    const root = workspaceRoot();
    const proposals = root
      ? (await new ProposalStore(root.fsPath).list()).slice(0, 4)
      : [];
    if (proposals.length)
      await host.webview.postMessage({
        type: 'proposalsLoaded',
        proposals,
      });
    return;
  }
  if (
    (message.type === 'autosave' || message.type === 'saveProject') &&
    message.document
  ) {
    host.document = message.document;
    host.setDocumentTitle(message.document.name);
    try {
      host.lastProjectUri = await writeProject(
        message.document,
        message.type === 'saveProject',
      );
      await host.context.workspaceState.update(
        'wireframeprompter.lastProject',
        host.lastProjectUri.toString(),
      );
      await host.sendProjects();
      if (message.type === 'saveProject') {
        await host.webview.postMessage({
          type: 'saved',
          filePath: host.lastProjectUri.fsPath,
        });
      }
    } catch (error) {
      if (message.type === 'saveProject') throw error;
    }
    return;
  }
  if (message.type === 'openProject') {
    const files = await vscode.window.showOpenDialog({
      canSelectMany: false,
      defaultUri: workspaceRoot(),
      filters: {
        [l('Проект WireFramePrompter', 'WireFramePrompter project')]: ['json'],
      },
      title: l(
        'Открыть проект WireFramePrompter',
        'Open WireFramePrompter project',
      ),
    });
    if (!files?.[0]) return;
    const source = decoder.decode(await vscode.workspace.fs.readFile(files[0]));
    try {
      host.setDocument(parseDocument(source));
      host.lastProjectUri = files[0];
      await host.context.workspaceState.update(
        'wireframeprompter.lastProject',
        files[0].toString(),
      );
    } catch {
      host.setProposals([parseProposal(source)]);
    }
    return;
  }
  if (message.type === 'exportProject' && message.document) {
    const root = workspaceRoot();
    const target = await vscode.window.showSaveDialog({
      defaultUri: root
        ? vscode.Uri.joinPath(
            root,
            `${safeFilename(message.document.name)}.wireframeprompter.json`,
          )
        : undefined,
      filters: {
        [l('Проект WireFramePrompter', 'WireFramePrompter project')]: ['json'],
      },
      title: l('Экспортировать проект', 'Export project'),
    });
    if (!target) return;
    await vscode.workspace.fs.writeFile(
      target,
      encoder.encode(serializeDocument(message.document)),
    );
    host.notice(l('Проект экспортирован', 'Project exported'));
    return;
  }
  if (message.type === 'exportProposal' && message.proposal) {
    const root = workspaceRoot();
    const target = await vscode.window.showSaveDialog({
      defaultUri: root
        ? vscode.Uri.joinPath(
            root,
            `${safeFilename(message.proposal.title)}.wireframeprompter-proposal.json`,
          )
        : undefined,
      filters: {
        [l('Предложение WireFramePrompter', 'WireFramePrompter proposal')]: [
          'json',
        ],
      },
      title: l('Экспортировать предложение макета', 'Export layout proposal'),
    });
    if (!target) return;
    await vscode.workspace.fs.writeFile(
      target,
      encoder.encode(serializeProposal(message.proposal)),
    );
    host.notice(l('Предложение экспортировано', 'Proposal exported'));
    return;
  }
  if (
    message.type === 'reviewProposal' &&
    message.proposalId &&
    message.decision
  ) {
    const store = proposalStore();
    const current = await store.get(message.proposalId);
    const updated = decideProposal(
      current,
      message.decision,
      message.comment ?? '',
    );
    await store.save(updated);
    await host.webview.postMessage({
      type: 'proposalUpdated',
      proposal: updated,
    });
    host.notice(
      updated.status === 'accepted'
        ? l(
            'Решение сохранено: макет принят',
            'Decision saved: layout accepted',
          )
        : l(
            'Решение сохранено: нужны правки',
            'Decision saved: changes requested',
          ),
    );
    return;
  }
  if (message.type === 'saveOutput' && typeof message.content === 'string') {
    const extension = message.extension === 'md' ? 'md' : 'txt';
    const root = workspaceRoot();
    const target = await vscode.window.showSaveDialog({
      defaultUri: root
        ? vscode.Uri.joinPath(
            root,
            `${safeFilename(message.suggestedName ?? 'wireframeprompter-prompt')}.${extension}`,
          )
        : undefined,
      filters: { [l('Текстовый файл', 'Text file')]: [extension] },
      title: l('Сохранить результат', 'Save output'),
    });
    if (!target) return;
    await vscode.workspace.fs.writeFile(
      target,
      encoder.encode(message.content),
    );
    host.notice(
      l(`Файл .${extension} сохранён`, `The .${extension} file is saved`),
    );
    return;
  }
  if (message.type === 'copy' && typeof message.content === 'string') {
    await vscode.env.clipboard.writeText(message.content);
    return;
  }
  if (message.type === 'insertChat' && typeof message.content === 'string') {
    await insertIntoChat(message.content);
    host.notice(
      l(
        'Макет вставлен в чат без отправки',
        'Layout inserted into the chat without sending',
      ),
    );
    return;
  }
  if (message.type === 'insertPrompt' && typeof message.content === 'string') {
    await insertIntoEditor(message.content);
    await host.webview.postMessage({ type: 'insertDone' });
  }
}

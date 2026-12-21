import * as vscode from 'vscode';
import {
  createDocument,
  generatePrompt,
  serializeDocument,
} from '@wireframeprompter/core';
import { ProposalStore } from '../mcp/store';
import { insertIntoChat, insertIntoEditor, trackTextEditor } from './editor';
import { l } from './locale';
import { WireFramePrompterPanel } from './WireFramePrompterPanel';
import { encoder, safeFilename, workspaceRoot } from './workspace';

async function openRequestedReview(
  context: vscode.ExtensionContext,
): Promise<void> {
  const root = workspaceRoot();
  if (!root) return;
  const store = new ProposalStore(root.fsPath);
  const request = await store.readReviewRequest();
  await WireFramePrompterPanel.showProposals(
    context,
    request?.proposalIds,
    request?.note ?? '',
  );
}

function registerMcpProvider(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.lm.registerMcpServerDefinitionProvider(
      'wireframeprompter.proposals',
      {
        provideMcpServerDefinitions: () => {
          const root = workspaceRoot();
          if (!root) return [];
          const definition = new vscode.McpStdioServerDefinition(
            l(
              'WireFramePrompter: предложения макетов',
              'WireFramePrompter: layout proposals',
            ),
            process.execPath,
            [context.asAbsolutePath('dist-extension/mcp-server.cjs')],
            {
              WIREFRAMEPROMPTER_WORKSPACE: root.fsPath,
              ELECTRON_RUN_AS_NODE: '1',
            },
            String(context.extension.packageJSON.version),
          );
          definition.cwd = root;
          return [definition];
        },
      },
    ),
  );
}

export function activate(context: vscode.ExtensionContext): void {
  registerMcpProvider(context);
  const reviewWatcher = vscode.workspace.createFileSystemWatcher(
    '**/.wireframeprompter/review-request.json',
  );
  let reviewTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleReview = () => {
    if (reviewTimer) clearTimeout(reviewTimer);
    reviewTimer = setTimeout(() => {
      void openRequestedReview(context).catch((error: unknown) => {
        void vscode.window.showErrorMessage(
          `WireFramePrompter: ${error instanceof Error ? error.message : l('не удалось открыть ревью', 'failed to open the review')}`,
        );
      });
    }, 120);
  };
  context.subscriptions.push(
    reviewWatcher,
    reviewWatcher.onDidCreate(scheduleReview),
    reviewWatcher.onDidChange(scheduleReview),
    {
      dispose: () => {
        if (reviewTimer) clearTimeout(reviewTimer);
      },
    },
    vscode.commands.registerCommand('wfp.reviewProposals', async () => {
      await openRequestedReview(context);
    }),
    vscode.commands.registerCommand(
      'wfp.toggleOpenOnStartup',
      async () => {
        const config = vscode.workspace.getConfiguration('wireframeprompter');
        const enabled = config.get<boolean>('openOnStartup', false);
        await config.update(
          'openOnStartup',
          !enabled,
          vscode.ConfigurationTarget.Global,
        );
        void vscode.window.showInformationMessage(
          enabled
            ? l(
                'Конструктор больше не будет автоматически открываться при запуске VS Code.',
                'The designer will no longer open automatically when VS Code starts.',
              )
            : l(
                'Конструктор будет автоматически открываться при следующем запуске VS Code.',
                'The designer will open automatically the next time VS Code starts.',
              ),
        );
      },
    ),
    vscode.window.onDidChangeActiveTextEditor(trackTextEditor),
    vscode.commands.registerCommand('wfp.open', () => {
      WireFramePrompterPanel.createOrShow(context);
    }),
    vscode.commands.registerCommand('wfp.new', () => {
      WireFramePrompterPanel.createOrShow(context, createDocument());
    }),
    vscode.commands.registerCommand('wfp.copyPrompt', async () => {
      const panel = WireFramePrompterPanel.createOrShow(context);
      const document = WireFramePrompterPanel.activeDocument();
      if (!document) return;
      await vscode.env.clipboard.writeText(generatePrompt(document));
      void vscode.window.showInformationMessage(
        l(
          'WireFramePrompter: готовый промпт скопирован.',
          'WireFramePrompter: the prompt has been copied.',
        ),
      );
      return panel;
    }),
    vscode.commands.registerCommand('wfp.insertPrompt', async () => {
      WireFramePrompterPanel.createOrShow(context);
      const document = WireFramePrompterPanel.activeDocument();
      if (!document) return;
      await insertIntoEditor(generatePrompt(document));
    }),
    vscode.commands.registerCommand('wfp.insertChat', async () => {
      WireFramePrompterPanel.createOrShow(context);
      const document = WireFramePrompterPanel.activeDocument();
      if (!document) return;
      await insertIntoChat(generatePrompt(document));
    }),
    vscode.commands.registerCommand('wfp.exportProject', async () => {
      const document =
        WireFramePrompterPanel.activeDocument() ?? createDocument();
      const root = workspaceRoot();
      const target = await vscode.window.showSaveDialog({
        defaultUri: root
          ? vscode.Uri.joinPath(
              root,
              `${safeFilename(document.name)}.wireframeprompter.json`,
            )
          : undefined,
        filters: {
          [l('Проект WireFramePrompter', 'WireFramePrompter project')]: [
            'json',
          ],
        },
      });
      if (target)
        await vscode.workspace.fs.writeFile(
          target,
          encoder.encode(serializeDocument(document)),
        );
    }),
  );
  const openOnStartup = vscode.workspace
    .getConfiguration('wireframeprompter')
    .get<boolean>('openOnStartup', false);
  if (openOnStartup) WireFramePrompterPanel.createOrShow(context);
}

export function deactivate(): void {}

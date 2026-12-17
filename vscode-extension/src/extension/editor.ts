import * as vscode from 'vscode';
import { l } from './locale';

let lastTextEditor: vscode.TextEditor | undefined =
  vscode.window.activeTextEditor;

export function trackTextEditor(editor: vscode.TextEditor | undefined): void {
  if (editor) lastTextEditor = editor;
}

export async function insertIntoChat(content: string): Promise<void> {
  try {
    const commands = await vscode.commands.getCommands(true);
    if (commands.includes('workbench.action.openAgentsWindow')) {
      await vscode.commands.executeCommand(
        'workbench.action.openAgentsWindow',
        {
          draft: { inputText: content, attachments: [] },
          source: 'commandPalette',
        },
      );
      return;
    }
  } catch {
    // Агентское окно недоступно — вставляем в обычный чат.
  }
  await vscode.commands.executeCommand('workbench.action.chat.open', {
    query: content,
    isPartialQuery: true,
  });
}

export async function insertIntoEditor(content: string): Promise<void> {
  const editor = vscode.window.activeTextEditor ?? lastTextEditor;
  if (!editor)
    throw new Error(
      l(
        'Нет активного текстового редактора для вставки.',
        'There is no active text editor to insert into.',
      ),
    );
  await editor.edit((editBuilder) => {
    if (editor.selection.isEmpty)
      editBuilder.insert(editor.selection.active, content);
    else editBuilder.replace(editor.selection, content);
  });
}

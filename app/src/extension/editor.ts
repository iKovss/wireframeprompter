import * as vscode from 'vscode'

let lastTextEditor: vscode.TextEditor | undefined = vscode.window.activeTextEditor

export function trackTextEditor(editor: vscode.TextEditor | undefined): void {
  if (editor) lastTextEditor = editor
}

export async function insertIntoChat(content: string): Promise<void> {
  await vscode.commands.executeCommand('workbench.action.chat.open', { query: content, isPartialQuery: true })
}

export async function insertIntoEditor(content: string): Promise<void> {
  const editor = vscode.window.activeTextEditor ?? lastTextEditor
  if (!editor) throw new Error('Нет активного текстового редактора для вставки.')
  await editor.edit((editBuilder) => {
    if (editor.selection.isEmpty) editBuilder.insert(editor.selection.active, content)
    else editBuilder.replace(editor.selection, content)
  })
}

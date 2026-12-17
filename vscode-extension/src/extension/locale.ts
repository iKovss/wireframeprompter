import * as vscode from 'vscode';

const isRu = (vscode.env.language ?? 'en').toLowerCase().startsWith('ru');

export function l(ru: string, en: string): string {
  return isRu ? ru : en;
}

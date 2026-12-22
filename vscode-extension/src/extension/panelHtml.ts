import * as vscode from 'vscode';
import { readFileSync } from 'node:fs';
import { decoder } from './workspace';

export function buildPanelHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
): string {
  const distUri = vscode.Uri.joinPath(extensionUri, 'dist');
  const indexUri = vscode.Uri.joinPath(distUri, 'index.html');
  let html = decoder.decode(readFileSync(indexUri.fsPath));
  html = html.replace(
    /(src|href)="([^"]+)"/g,
    (match, attribute: string, path: string) => {
      if (/^(https?:|data:|#)/.test(path)) return match;
      const clean = path.replace(/^\.\//, '').replace(/^\//, '');
      const uri = webview.asWebviewUri(vscode.Uri.joinPath(distUri, clean));
      return `${attribute}="${uri}"`;
    },
  );
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource}; script-src ${webview.cspSource}; manifest-src ${webview.cspSource}; worker-src ${webview.cspSource} blob:;">`;
  return html.replace('<head>', `<head>${csp}`);
}

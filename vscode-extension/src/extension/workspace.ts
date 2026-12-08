import * as vscode from 'vscode'
import { serializeDocument, type LayoutDocument } from '@wireframeprompter/core'
import { ProposalStore } from '../mcp/store'
import { l } from './locale'

export const encoder = new TextEncoder()
export const decoder = new TextDecoder()

export function safeFilename(value: string): string {
  const normalized = value.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-')
  return normalized.slice(0, 80) || l('макет', 'layout')
}

export function workspaceRoot(): vscode.Uri | undefined {
  return vscode.workspace.workspaceFolders?.[0]?.uri
}

export function proposalStore(): ProposalStore {
  const root = workspaceRoot()
  if (!root) throw new Error(l('Откройте папку workspace, чтобы работать с предложениями макетов.', 'Open a workspace folder to work with layout proposals.'))
  return new ProposalStore(root.fsPath)
}

export async function writeProject(document: LayoutDocument, explicit: boolean): Promise<vscode.Uri> {
  const root = workspaceRoot()
  if (!root) throw new Error(l('Откройте папку workspace, чтобы сохранить проект.', 'Open a workspace folder to save the project.'))
  const directory = vscode.Uri.joinPath(root, '.wireframeprompter')
  await vscode.workspace.fs.createDirectory(directory)
  const target = vscode.Uri.joinPath(directory, `${safeFilename(document.name)}.wireframeprompter.json`)
  await vscode.workspace.fs.writeFile(target, encoder.encode(serializeDocument(document)))
  if (explicit) void vscode.window.setStatusBarMessage(`WireFramePrompter: ${target.fsPath}`, 3000)
  return target
}

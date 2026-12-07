import {
  decideProposal,
  parseDocument,
  parseProposal,
  serializeDocument,
  serializeProposal,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
} from '@/core'

export type HostMessage =
  | { type: 'projectLoaded'; document: LayoutDocument; filePath?: string }
  | { type: 'saved'; filePath?: string }
  | { type: 'insertDone' }
  | { type: 'notice'; message: string; tone?: 'info' | 'error' }
  | { type: 'theme'; theme: 'light' | 'dark' }
  | { type: 'proposalsLoaded'; proposals: LayoutProposal[]; note?: string }
  | { type: 'proposalUpdated'; proposal: LayoutProposal }

export interface HostAdapter {
  mode: 'browser' | 'vscode'
  loadInitial: () => Promise<LayoutDocument | null>
  loadProposals: () => Promise<LayoutProposal[]>
  save: (document: LayoutDocument, explicit?: boolean) => void
  pickProject: () => void
  exportProject: (document: LayoutDocument) => void
  exportProposal: (proposal: LayoutProposal) => void
  reviewProposal: (proposalId: string, decision: ProposalDecision, comment: string) => void
  saveOutput: (content: string, extension: 'txt' | 'md', suggestedName: string) => void
  copy: (content: string) => Promise<boolean>
  insertPrompt: (prompt: string) => void
  insertChat: (prompt: string) => void
  subscribe: (listener: (message: HostMessage) => void) => () => void
}

const STORAGE_KEY = 'wireframeprompter.autosave.v1'
const PROPOSALS_KEY = 'wireframeprompter.proposals.v1'
const LEGACY_STORAGE_KEY = 'karkas.autosave.v1'
const LEGACY_PROPOSALS_KEY = 'karkas.proposals.v1'

function download(content: string, filename: string, type = 'application/json') {
  const blob = new Blob([content], { type: `${type};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function browserCopy(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content)
    return true
  } catch {
    const textarea = window.document.createElement('textarea')
    textarea.value = content
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    window.document.body.appendChild(textarea)
    textarea.select()
    const success = window.document.execCommand('copy')
    textarea.remove()
    return success
  }
}

export function createBrowserHost(onPick: (document: LayoutDocument) => void): HostAdapter {
  const listeners = new Set<(message: HostMessage) => void>()
  const notify = (message: HostMessage) => listeners.forEach((listener) => listener(message))
  let proposals: LayoutProposal[] = []
  const persistProposals = () => localStorage.setItem(PROPOSALS_KEY, JSON.stringify(proposals.map((proposal) => JSON.parse(serializeProposal(proposal)))))
  const upsertProposal = (proposal: LayoutProposal) => {
    proposals = [...proposals.filter((item) => item.id !== proposal.id), proposal]
    persistProposals()
  }
  return {
    mode: 'browser',
    async loadInitial() {
      const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
      if (!saved) return null
      try {
        return parseDocument(saved)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
        localStorage.removeItem(LEGACY_STORAGE_KEY)
        return null
      }
    },
    async loadProposals() {
      try {
        const saved = JSON.parse(localStorage.getItem(PROPOSALS_KEY) ?? localStorage.getItem(LEGACY_PROPOSALS_KEY) ?? '[]') as unknown[]
        proposals = saved.map((proposal) => parseProposal(JSON.stringify(proposal)))
      } catch {
        proposals = []
        localStorage.removeItem(PROPOSALS_KEY)
        localStorage.removeItem(LEGACY_PROPOSALS_KEY)
      }
      return proposals
    },
    save(document) {
      localStorage.setItem(STORAGE_KEY, serializeDocument(document))
    },
    pickProject() {
      const input = window.document.createElement('input')
      input.type = 'file'
      input.accept = '.json,.wireframeprompter.json,.wireframeprompter-proposal.json,.karkas.json,.karkas-proposal.json,application/json'
      input.addEventListener('change', async () => {
        const file = input.files?.[0]
        if (!file) return
        const source = await file.text()
        try {
          onPick(parseDocument(source))
          return
        } catch (documentError) {
          try {
            const proposal = parseProposal(source)
            upsertProposal(proposal)
            notify({ type: 'proposalsLoaded', proposals: [proposal] })
          } catch {
            notify({ type: 'notice', message: documentError instanceof Error ? documentError.message : 'Не удалось открыть проект.', tone: 'error' })
          }
        }
      })
      input.click()
    },
    exportProject(document) {
      download(serializeDocument(document), `${document.name || 'макет'}.wireframeprompter.json`)
    },
    exportProposal(proposal) {
      download(serializeProposal(proposal), `${proposal.title || 'предложение'}.wireframeprompter-proposal.json`)
    },
    reviewProposal(proposalId, decision, comment) {
      const current = proposals.find((proposal) => proposal.id === proposalId)
      if (!current) {
        notify({ type: 'notice', message: 'Предложение не найдено.', tone: 'error' })
        return
      }
      const proposal = decideProposal(current, decision, comment)
      upsertProposal(proposal)
      notify({ type: 'proposalUpdated', proposal })
    },
    saveOutput(content, extension, suggestedName) {
      download(content, `${suggestedName}.${extension}`, 'text/plain')
    },
    copy: browserCopy,
    insertPrompt() {},
    insertChat() {},
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

interface VsCodeApi {
  postMessage: (message: unknown) => void
  getState: () => unknown
  setState: (state: unknown) => void
}

declare global {
  interface Window {
    acquireVsCodeApi?: () => VsCodeApi
  }
}

export function createVsCodeHost(): HostAdapter {
  const api = window.acquireVsCodeApi?.()
  if (!api) throw new Error('VS Code API недоступен')
  return {
    mode: 'vscode',
    async loadInitial() {
      const state = api.getState() as { document?: LayoutDocument } | undefined
      api.postMessage({ type: 'ready' })
      return state?.document ?? null
    },
    async loadProposals() {
      api.postMessage({ type: 'loadProposals' })
      return []
    },
    save(document, explicit = false) {
      api.setState({ document })
      api.postMessage({ type: explicit ? 'saveProject' : 'autosave', document })
    },
    pickProject() {
      api.postMessage({ type: 'openProject' })
    },
    exportProject(document) {
      api.postMessage({ type: 'exportProject', document })
    },
    exportProposal(proposal) {
      api.postMessage({ type: 'exportProposal', proposal })
    },
    reviewProposal(proposalId, decision, comment) {
      api.postMessage({ type: 'reviewProposal', proposalId, decision, comment })
    },
    saveOutput(content, extension, suggestedName) {
      api.postMessage({ type: 'saveOutput', content, extension, suggestedName })
    },
    async copy(content) {
      api.postMessage({ type: 'copy', content })
      return true
    },
    insertPrompt(prompt) {
      api.postMessage({ type: 'insertPrompt', content: prompt })
    },
    insertChat(prompt) {
      api.postMessage({ type: 'insertChat', content: prompt })
    },
    subscribe(listener) {
      const handler = (event: MessageEvent<HostMessage>) => listener(event.data)
      window.addEventListener('message', handler)
      return () => window.removeEventListener('message', handler)
    },
  }
}

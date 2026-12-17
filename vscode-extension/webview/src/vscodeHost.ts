import type {
  LayoutDocument,
  LayoutProposal,
  ProposalDecision,
} from '@wireframeprompter/core';
import type { HostAdapter, HostMessage } from '@wireframeprompter/editor-ui';

interface VsCodeApi {
  postMessage: (message: unknown) => void;
  getState: () => unknown;
  setState: (state: unknown) => void;
}

declare global {
  interface Window {
    acquireVsCodeApi?: () => VsCodeApi;
  }
}

export function createVsCodeHost(): HostAdapter {
  const api = window.acquireVsCodeApi?.();
  if (!api) throw new Error('VS Code API недоступен');
  return {
    mode: 'vscode',
    async loadInitial() {
      const state = api.getState() as { document?: LayoutDocument } | undefined;
      api.postMessage({ type: 'ready' });
      return state?.document ?? null;
    },
    async loadProposals() {
      api.postMessage({ type: 'loadProposals' });
      return [];
    },
    save(document, explicit = false) {
      api.setState({ document });
      api.postMessage({
        type: explicit ? 'saveProject' : 'autosave',
        document,
      });
    },
    pickProject() {
      api.postMessage({ type: 'openProject' });
    },
    listProjects() {
      api.postMessage({ type: 'listProjects' });
    },
    openProjectFile(fileName: string) {
      api.postMessage({ type: 'openProjectFile', fileName });
    },
    exportProject(document) {
      api.postMessage({ type: 'exportProject', document });
    },
    exportProposal(proposal: LayoutProposal) {
      api.postMessage({ type: 'exportProposal', proposal });
    },
    reviewProposal(
      proposalId: string,
      decision: ProposalDecision,
      comment: string,
    ) {
      api.postMessage({
        type: 'reviewProposal',
        proposalId,
        decision,
        comment,
      });
    },
    saveOutput(content, extension, suggestedName) {
      api.postMessage({
        type: 'saveOutput',
        content,
        extension,
        suggestedName,
      });
    },
    async copy(content) {
      api.postMessage({ type: 'copy', content });
      return true;
    },
    insertPrompt(prompt) {
      api.postMessage({ type: 'insertPrompt', content: prompt });
    },
    insertChat(prompt) {
      api.postMessage({ type: 'insertChat', content: prompt });
    },
    subscribe(listener) {
      const handler = (event: MessageEvent<HostMessage>) =>
        listener(event.data);
      window.addEventListener('message', handler);
      return () => window.removeEventListener('message', handler);
    },
  };
}

import type { LayoutDocument, LayoutProposal, ProposalDecision } from '@/core';

export interface ProjectRef {
  fileName: string;
  name: string;
}

export type HostMessage =
  | { type: 'projectLoaded'; document: LayoutDocument; filePath?: string }
  | { type: 'projectsListed'; projects: ProjectRef[]; currentFileName?: string }
  | { type: 'saved'; filePath?: string }
  | { type: 'insertDone' }
  | { type: 'notice'; message: string; tone?: 'info' | 'error' }
  | { type: 'theme'; theme: 'light' | 'dark' }
  | { type: 'proposalsLoaded'; proposals: LayoutProposal[]; note?: string }
  | { type: 'proposalUpdated'; proposal: LayoutProposal };

export interface HostAdapter {
  mode: 'browser' | 'vscode';
  loadInitial: () => Promise<LayoutDocument | null>;
  loadProposals: () => Promise<LayoutProposal[]>;
  save: (document: LayoutDocument, explicit?: boolean) => void;
  pickProject: () => void;
  listProjects: () => void;
  openProjectFile: (fileName: string) => void;
  exportProject: (document: LayoutDocument) => void;
  exportProposal: (proposal: LayoutProposal) => void;
  reviewProposal: (
    proposalId: string,
    decision: ProposalDecision,
    comment: string,
  ) => void;
  saveOutput: (
    content: string,
    extension: 'txt' | 'md',
    suggestedName: string,
  ) => void;
  copy: (content: string) => Promise<boolean>;
  insertPrompt: (prompt: string) => void;
  insertChat: (prompt: string) => void;
  subscribe: (listener: (message: HostMessage) => void) => () => void;
}

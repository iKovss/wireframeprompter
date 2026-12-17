import {
  generateLayoutJson,
  generateScheme,
  type LayoutProposal,
} from '@wireframeprompter/core';
import type { ProposalStore } from './store';

export function errorResult(error: unknown) {
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: error instanceof Error ? error.message : String(error),
      },
    ],
  };
}

export function proposalData(store: ProposalStore, proposal: LayoutProposal) {
  return {
    proposal,
    filePath: store.filePath(proposal.id),
    scheme: generateScheme(proposal.document),
    layout: JSON.parse(generateLayoutJson(proposal.document)) as unknown,
  };
}

export function proposalSummary(proposal: LayoutProposal) {
  return {
    id: proposal.id,
    groupId: proposal.groupId,
    title: proposal.title,
    summary: proposal.summary,
    status: proposal.status,
    revision: proposal.revision,
    elements: proposal.document.elements.length,
    updatedAt: proposal.updatedAt,
    feedback: proposal.feedback,
  };
}

export function previewText(proposal: LayoutProposal): string {
  return [
    `${proposal.title} [${proposal.id}]`,
    `Статус: ${proposal.status}; ревизия: ${proposal.revision}`,
    proposal.summary,
    '',
    generateScheme(proposal.document),
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

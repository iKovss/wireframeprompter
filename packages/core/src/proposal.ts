import { createId } from './document';
import { parseDocument } from './serialize';
import type { LayoutDocument } from './types';

export const PROPOSAL_FORMAT = 'wireframeprompter-layout-proposal' as const;
export const PROPOSAL_VERSION = 1 as const;
export const REVIEW_REQUEST_FORMAT =
  'wireframeprompter-review-request' as const;

export type ProposalStatus =
  'draft' | 'in_review' | 'accepted' | 'changes_requested' | 'archived';
export type ProposalDecision = 'accepted' | 'changes_requested';

export interface ProposalFeedback {
  comment: string;
  updatedAt: string;
}

/** A versioned agent-authored layout awaiting an explicit human decision. */
export interface LayoutProposal {
  format: typeof PROPOSAL_FORMAT;
  version: typeof PROPOSAL_VERSION;
  id: string;
  groupId: string;
  title: string;
  summary: string;
  rationale: string;
  document: LayoutDocument;
  status: ProposalStatus;
  revision: number;
  feedback?: ProposalFeedback;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRequest {
  format: typeof REVIEW_REQUEST_FORMAT;
  version: typeof PROPOSAL_VERSION;
  proposalIds: string[];
  note: string;
  createdAt: string;
}

export class ProposalValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProposalValidationError';
  }
}

export function createProposal(input: {
  title: string;
  summary?: string;
  rationale?: string;
  document: LayoutDocument;
  groupId?: string;
}): LayoutProposal {
  const now = new Date().toISOString();
  return {
    format: PROPOSAL_FORMAT,
    version: PROPOSAL_VERSION,
    id: createId('proposal'),
    groupId: input.groupId ?? createId('review'),
    title: input.title.trim() || input.document.name,
    summary: input.summary?.trim() ?? '',
    rationale: input.rationale?.trim() ?? '',
    document: input.document,
    status: 'draft',
    revision: 1,
    createdAt: now,
    updatedAt: now,
  };
}

export function reviseProposal(
  proposal: LayoutProposal,
  changes: Partial<
    Pick<
      LayoutProposal,
      'title' | 'summary' | 'rationale' | 'document' | 'groupId'
    >
  >,
  expectedRevision?: number,
): LayoutProposal {
  if (
    expectedRevision !== undefined &&
    proposal.revision !== expectedRevision
  ) {
    throw new ProposalValidationError(
      `Предложение изменилось: ожидалась ревизия ${expectedRevision}, текущая — ${proposal.revision}. Получите его заново.`,
    );
  }
  const hasDocumentChange = changes.document !== undefined;
  return {
    ...proposal,
    title: changes.title ?? proposal.title,
    summary: changes.summary ?? proposal.summary,
    rationale: changes.rationale ?? proposal.rationale,
    groupId: changes.groupId ?? proposal.groupId,
    document: changes.document ?? proposal.document,
    id: proposal.id,
    format: PROPOSAL_FORMAT,
    version: PROPOSAL_VERSION,
    revision: proposal.revision + 1,
    status: hasDocumentChange ? 'draft' : proposal.status,
    feedback: hasDocumentChange ? undefined : proposal.feedback,
    createdAt: proposal.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export function presentProposals(proposal: LayoutProposal): LayoutProposal {
  if (proposal.status === 'archived') {
    throw new ProposalValidationError(
      'Архивное предложение нельзя отправить на ревью.',
    );
  }
  return {
    ...proposal,
    status: 'in_review',
    feedback: undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function decideProposal(
  proposal: LayoutProposal,
  decision: ProposalDecision,
  comment = '',
): LayoutProposal {
  return {
    ...proposal,
    status: decision,
    feedback: { comment: comment.trim(), updatedAt: new Date().toISOString() },
    updatedAt: new Date().toISOString(),
  };
}

export function serializeProposal(proposal: LayoutProposal): string {
  return JSON.stringify(proposal, null, 2);
}

export function parseProposal(source: string): LayoutProposal {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new ProposalValidationError(
      'Предложение не содержит корректный JSON.',
    );
  }
  if (!value || typeof value !== 'object') {
    throw new ProposalValidationError('Предложение должно быть JSON-объектом.');
  }
  const proposal = value as Partial<LayoutProposal>;
  const format: unknown = proposal.format;
  const validStatuses = new Set<ProposalStatus>([
    'draft',
    'in_review',
    'accepted',
    'changes_requested',
    'archived',
  ]);
  if (
    (format !== PROPOSAL_FORMAT && format !== 'karkas-layout-proposal') ||
    proposal.version !== PROPOSAL_VERSION
  ) {
    throw new ProposalValidationError(
      'Формат или версия предложения не поддерживаются.',
    );
  }
  if (
    typeof proposal.id !== 'string' ||
    typeof proposal.groupId !== 'string' ||
    typeof proposal.title !== 'string' ||
    typeof proposal.revision !== 'number' ||
    !proposal.document ||
    !validStatuses.has(proposal.status as ProposalStatus)
  ) {
    throw new ProposalValidationError(
      'В предложении отсутствуют обязательные поля.',
    );
  }
  const document = parseDocument(JSON.stringify(proposal.document));
  return { ...proposal, format: PROPOSAL_FORMAT, document } as LayoutProposal;
}

export function proposalStatusLabel(status: ProposalStatus): string {
  const labels: Record<ProposalStatus, string> = {
    draft: 'Черновик',
    in_review: 'На ревью',
    accepted: 'Принят',
    changes_requested: 'Нужны правки',
    archived: 'В архиве',
  };
  return labels[status];
}

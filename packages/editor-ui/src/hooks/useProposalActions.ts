import { useCallback } from 'react';
import {
  decideProposal,
  generatePrompt,
  type LayoutProposal,
  type ProposalDecision,
} from '@/core';
import { t } from '@/i18n';
import type { HostAdapter } from '@/platform/host';

interface ProposalActionsOptions {
  host: HostAdapter;
  importDocument: (proposal: LayoutProposal) => void;
  showNotice: (message: string, tone?: 'info' | 'error') => void;
  setProposals: (
    update: (current: LayoutProposal[]) => LayoutProposal[],
  ) => void;
  setReviewOpen: (open: boolean) => void;
}

/** Действия с предложениями макетов: решение, копирование промпта, открытие в редакторе. */
export function useProposalActions({
  host,
  importDocument,
  showNotice,
  setProposals,
  setReviewOpen,
}: ProposalActionsOptions) {
  const reviewProposal = useCallback(
    (proposal: LayoutProposal, decision: ProposalDecision, comment: string) => {
      const updated = decideProposal(proposal, decision, comment);
      setProposals((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      host.reviewProposal(proposal.id, decision, comment);
      showNotice(
        decision === 'accepted' ? t('app.accepted') : t('app.changesSent'),
      );
    },
    [host, setProposals, showNotice],
  );

  const copyProposalPrompt = useCallback(
    (proposal: LayoutProposal) => {
      void host.copy(generatePrompt(proposal.document)).then((success) => {
        showNotice(
          success ? t('app.proposalPromptCopied') : t('app.copyFailed'),
          success ? 'info' : 'error',
        );
      });
    },
    [host, showNotice],
  );

  const openProposalInEditor = useCallback(
    (proposal: LayoutProposal) => {
      importDocument(proposal);
      setReviewOpen(false);
    },
    [importDocument, setReviewOpen],
  );

  return { reviewProposal, copyProposalPrompt, openProposalInEditor };
}

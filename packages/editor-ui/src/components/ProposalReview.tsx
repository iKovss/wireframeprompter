import { useMemo, useState } from 'react';
import { ClosedShapeDiagonals } from '@/components/ClosedShapeDiagonals';
import {
  ArrowLeft,
  Braces,
  Check,
  CheckCircle2,
  Clipboard,
  Code2,
  Download,
  Eye,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react';
import {
  generateLayoutJson,
  generateScheme,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
  type ProposalStatus,
} from '@/core';
import { plural, t, type StringKey } from '@/i18n';

function statusLabel(status: ProposalStatus): string {
  return t(`status.${status}` as StringKey);
}

function ProposalPreview({ document }: { document: LayoutDocument }) {
  const elements = [...document.elements].sort((a, b) => a.z - b.z);
  return (
    <div className="proposal-canvas-wrap">
      <svg
        className="proposal-canvas"
        viewBox={`0 0 ${document.width} ${document.height}`}
        role="img"
        aria-label={t('review.previewAria', { name: document.name })}
      >
        <rect
          width={document.width}
          height={document.height}
          className="proposal-canvas-bg"
        />
        {elements.map((element) => {
          if (element.type === 'line') {
            return (
              <line
                key={element.id}
                x1={element.x}
                y1={element.y}
                x2={element.x2 ?? element.x + element.width}
                y2={element.y2 ?? element.y + element.height}
                className="proposal-line"
              />
            );
          }
          const isText = element.type === 'text';
          return (
            <g key={element.id}>
              {!isText && (
                <rect
                  x={element.x}
                  y={element.y}
                  width={element.width}
                  height={element.height}
                  rx={Math.min(8, document.gridSize / 2)}
                  className="proposal-block"
                />
              )}
              <ClosedShapeDiagonals
                element={element}
                className="proposal-diagonal"
              />
              {element.label && (
                <text
                  x={
                    element.x +
                    (isText ? 0 : Math.max(10, document.gridSize / 2))
                  }
                  y={
                    element.y +
                    Math.max(
                      20,
                      Math.min(element.height / 2, document.gridSize * 1.5),
                    )
                  }
                  className={
                    isText ? 'proposal-standalone-text' : 'proposal-block-label'
                  }
                >
                  {element.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <span className="canvas-dimensions">
        {document.width} × {document.height} ·{' '}
        {t('insp.elementsCount', { count: document.elements.length })}
      </span>
    </div>
  );
}

function ProposalDetail({
  proposal,
  note,
  onDecision,
  onExport,
  onCopyPrompt,
  onOpenEditor,
}: {
  proposal: LayoutProposal;
  note: string;
  onDecision: (decision: ProposalDecision, comment: string) => void;
  onExport: () => void;
  onCopyPrompt: () => void;
  onOpenEditor: () => void;
}) {
  const [tab, setTab] = useState<'visual' | 'scheme' | 'json'>('visual');
  const [comment, setComment] = useState(proposal.feedback?.comment ?? '');
  const output = useMemo(
    () =>
      tab === 'json'
        ? generateLayoutJson(proposal.document)
        : generateScheme(proposal.document),
    [proposal.document, tab],
  );

  return (
    <>
      <section className="review-stage" aria-label={t('review.viewAria')}>
        <div className="review-stage-heading">
          <div>
            <span className="eyebrow">
              {t('review.revision', { revision: proposal.revision })}
            </span>
            <h2>{proposal.title}</h2>
          </div>
          <span className={`proposal-status status-${proposal.status}`}>
            {statusLabel(proposal.status)}
          </span>
        </div>
        {proposal.summary && (
          <p className="proposal-summary">{proposal.summary}</p>
        )}
        <div
          className="review-tabs"
          role="tablist"
          aria-label={t('review.tabsAria')}
        >
          <button
            role="tab"
            aria-selected={tab === 'visual'}
            className={tab === 'visual' ? 'active' : ''}
            onClick={() => setTab('visual')}
          >
            <Eye size={15} />
            {t('review.tabLayout')}
          </button>
          <button
            role="tab"
            aria-selected={tab === 'scheme'}
            className={tab === 'scheme' ? 'active' : ''}
            onClick={() => setTab('scheme')}
          >
            <Code2 size={15} />
            Unicode
          </button>
          <button
            role="tab"
            aria-selected={tab === 'json'}
            className={tab === 'json' ? 'active' : ''}
            onClick={() => setTab('json')}
          >
            <Braces size={15} />
            JSON
          </button>
        </div>
        <div className="review-output">
          {tab === 'visual' ? (
            <ProposalPreview document={proposal.document} />
          ) : (
            <pre>{output}</pre>
          )}
        </div>
        {proposal.rationale && (
          <details className="proposal-rationale">
            <summary>{t('review.aiRationale')}</summary>
            <p>{proposal.rationale}</p>
          </details>
        )}
      </section>

      <aside className="review-decision" aria-label={t('review.decisionAria')}>
        <div className="decision-heading">
          <MessageSquareText size={19} />
          <div>
            <span className="eyebrow">{t('review.checkpoint')}</span>
            <h3>{t('review.yourDecision')}</h3>
          </div>
        </div>
        {note && <blockquote className="agent-note">{note}</blockquote>}
        <p className="decision-copy">{t('review.decisionCopy')}</p>
        <label className="review-comment">
          <span>{t('review.commentForAgent')}</span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={t('review.commentPlaceholder')}
            rows={6}
          />
        </label>
        <div className="decision-actions">
          <button
            className="button primary full-width"
            onClick={() => onDecision('accepted', comment)}
          >
            <Check size={17} />
            {t('review.accept')}
          </button>
          <button
            className="button secondary full-width"
            onClick={() => onDecision('changes_requested', comment)}
          >
            <RotateCcw size={16} />
            {t('review.requestChanges')}
          </button>
        </div>
        {proposal.status === 'accepted' && (
          <div className="accepted-next">
            <CheckCircle2 size={18} />
            <p>
              {t('review.acceptedBefore')}
              <code>prepare_layout_implementation</code>
              {t('review.acceptedAfter')}
            </p>
            <button
              className="button secondary full-width"
              onClick={onCopyPrompt}
            >
              <Clipboard size={16} />
              {t('review.copyPrompt')}
            </button>
            <button className="button subtle full-width" onClick={onOpenEditor}>
              {t('review.openEditor')}
            </button>
          </div>
        )}
        {proposal.status === 'changes_requested' && (
          <div className="review-saved-note">
            <RotateCcw size={16} />
            {t('review.changesSaved')}
          </div>
        )}
        <button
          className="button subtle full-width export-proposal"
          onClick={onExport}
        >
          <Download size={16} />
          {t('review.export')}
        </button>
      </aside>
    </>
  );
}

export function ProposalReview({
  proposals,
  note,
  onClose,
  onDecision,
  onExport,
  onCopyPrompt,
  onOpenEditor,
}: {
  proposals: LayoutProposal[];
  note: string;
  onClose: () => void;
  onDecision: (
    proposal: LayoutProposal,
    decision: ProposalDecision,
    comment: string,
  ) => void;
  onExport: (proposal: LayoutProposal) => void;
  onCopyPrompt: (proposal: LayoutProposal) => void;
  onOpenEditor: (proposal: LayoutProposal) => void;
}) {
  const [selectedId, setSelectedId] = useState(proposals[0]?.id ?? '');
  const selected =
    proposals.find((proposal) => proposal.id === selectedId) ?? proposals[0];
  if (!selected) return null;

  return (
    <main className="review-shell">
      <div className="review-topbar">
        <button className="button subtle" onClick={onClose}>
          <ArrowLeft size={16} />
          {t('review.back')}
        </button>
        <div>
          <span className="eyebrow">{t('review.eyebrow')}</span>
          <h1>{t('review.title')}</h1>
        </div>
        <span className="review-count">
          {proposals.length}{' '}
          {plural(
            proposals.length,
            ['вариант', 'варианта', 'вариантов'],
            ['variant', 'variants'],
          )}
        </span>
      </div>
      <div className="review-layout">
        <nav className="proposal-list" aria-label={t('review.listAria')}>
          <span className="proposal-list-title">{t('review.listTitle')}</span>
          {proposals.map((proposal, index) => (
            <button
              key={proposal.id}
              className={`proposal-list-item ${selected.id === proposal.id ? 'active' : ''}`}
              onClick={() => setSelectedId(proposal.id)}
              aria-pressed={selected.id === proposal.id}
            >
              <span className="variant-letter">
                {String.fromCharCode(65 + index)}
              </span>
              <span className="variant-copy">
                <strong>{proposal.title}</strong>
                <small>
                  {t('review.revision', { revision: proposal.revision })} ·{' '}
                  {statusLabel(proposal.status)}
                </small>
              </span>
            </button>
          ))}
        </nav>
        <ProposalDetail
          key={`${selected.id}-${selected.revision}`}
          proposal={selected}
          note={note}
          onDecision={(decision, comment) =>
            onDecision(selected, decision, comment)
          }
          onExport={() => onExport(selected)}
          onCopyPrompt={() => onCopyPrompt(selected)}
          onOpenEditor={() => onOpenEditor(selected)}
        />
      </div>
    </main>
  );
}

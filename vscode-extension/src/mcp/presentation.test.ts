import { describe, expect, it } from 'vitest';
import {
  createDocument,
  createProposal,
  createElement,
  type LayoutProposal,
} from '@wireframeprompter/core';
import {
  errorResult,
  previewText,
  proposalData,
  proposalSummary,
} from './presentation';
import { ProposalStore } from './store';

function sampleProposal(): LayoutProposal {
  const document = createDocument('Карточки', { width: 800, height: 600 });
  document.elements = [
    createElement('rectangle', { x: 0, y: 0 }, { x: 800, y: 80 }, 0, 20),
  ];
  return createProposal({
    title: 'Вариант А',
    summary: 'Шапка и список',
    document,
  });
}

describe('presentation', () => {
  it('errorResult возвращает текст ошибки в контенте', () => {
    const result = errorResult(new Error('Что-то сломалось'));
    expect(result.isError).toBe(true);
    expect(result.content[0]).toEqual({
      type: 'text',
      text: 'Что-то сломалось',
    });
    expect(errorResult('строка').content[0].text).toBe('строка');
  });

  it('proposalSummary отражает статус, ревизию и число элементов', () => {
    const proposal = sampleProposal();
    const summary = proposalSummary(proposal);
    expect(summary).toMatchObject({
      id: proposal.id,
      groupId: proposal.groupId,
      title: 'Вариант А',
      summary: 'Шапка и список',
      status: 'draft',
      revision: 1,
      elements: 1,
    });
    expect(summary.updatedAt).toBe(proposal.updatedAt);
    expect(summary.feedback).toBeUndefined();
  });

  it('proposalData добавляет схему, layout и путь к файлу', () => {
    const proposal = sampleProposal();
    const store = new ProposalStore('/tmp/workspace');
    const data = proposalData(store, proposal);
    expect(data.filePath).toContain('.wireframeprompter');
    expect(data.filePath).toContain(
      `${proposal.id}.wireframeprompter-proposal.json`,
    );
    expect(data.scheme).toContain('─');
    expect(data.layout).toMatchObject({
      format: 'wfp-layout',
      document: { viewport: { width: 800, height: 600 } },
    });
    expect((data.layout as { elements: unknown[] }).elements).toHaveLength(1);
  });

  it('previewText объединяет заголовок, статус и схему', () => {
    const proposal = sampleProposal();
    const text = previewText(proposal);
    expect(text).toContain(`Вариант А [${proposal.id}]`);
    expect(text).toContain('Статус: draft; ревизия: 1');
    expect(text).toContain('Шапка и список');
    expect(text).toContain('─');
  });
});

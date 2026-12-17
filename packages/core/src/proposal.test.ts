import { describe, expect, it } from 'vitest';
import { createDocument } from './document';
import {
  createProposal,
  decideProposal,
  parseProposal,
  reviseProposal,
  serializeProposal,
} from './proposal';

function proposal() {
  return createProposal({ title: 'Вариант', document: createDocument('Тест') });
}

describe('layout proposals', () => {
  it('tracks revisions and resets human feedback when geometry changes', () => {
    const reviewed = decideProposal(
      proposal(),
      'changes_requested',
      'Увеличить шапку',
    );
    const revised = reviseProposal(reviewed, {
      document: { ...reviewed.document, height: 800 },
    });
    expect(revised.revision).toBe(2);
    expect(revised.status).toBe('draft');
    expect(revised.feedback).toBeUndefined();
    expect(() => reviseProposal(revised, { title: 'Конфликт' }, 1)).toThrow(
      'ожидалась ревизия 1',
    );
  });

  it('round-trips proposals and validates their nested layout document', () => {
    const accepted = decideProposal(proposal(), 'accepted', 'Подходит');
    expect(parseProposal(serializeProposal(accepted))).toMatchObject({
      status: 'accepted',
      feedback: { comment: 'Подходит' },
      document: { format: 'wireframeprompter-layout' },
    });
    const legacy = parseProposal(
      JSON.stringify({
        ...accepted,
        format: 'karkas-layout-proposal',
        document: { ...accepted.document, format: 'karkas-layout' },
      }),
    );
    expect(legacy.format).toBe('wireframeprompter-layout-proposal');
    expect(legacy.document.format).toBe('wireframeprompter-layout');
    expect(() =>
      parseProposal(
        JSON.stringify({ ...accepted, document: { format: 'broken' } }),
      ),
    ).toThrow();
  });
});

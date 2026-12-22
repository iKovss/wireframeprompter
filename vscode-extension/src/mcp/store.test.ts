import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDocument, createProposal } from '@wireframeprompter/core';
import { ProposalStore } from './store';

describe('ProposalStore', () => {
  let directory: string;
  let store: ProposalStore;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'wireframeprompter-store-'));
    store = new ProposalStore(directory);
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('сохраняет и читает предложение, создавая каталоги', async () => {
    const proposal = createProposal({
      title: 'Вариант А',
      summary: 'Первый',
      document: createDocument('Макет'),
    });
    await store.save(proposal);
    const restored = await store.get(proposal.id);
    expect(restored).toEqual(proposal);
    expect(store.filePath(proposal.id)).toBe(
      join(
        directory,
        '.wireframeprompter',
        'proposals',
        `${proposal.id}.wireframeprompter-proposal.json`,
      ),
    );
  });

  it('сообщает об отсутствии предложения и отклоняет опасные идентификаторы', async () => {
    await expect(store.get('missing-id')).rejects.toThrow('не найдено');
    expect(() => store.filePath('../escape')).toThrow(
      'Некорректный идентификатор',
    );
    expect(() => store.filePath('with/slash')).toThrow(
      'Некорректный идентификатор',
    );
    await expect(store.requestReview(['../escape'])).rejects.toThrow(
      'Некорректный идентификатор',
    );
  });

  it('возвращает пустой список без каталога и сортирует по updatedAt desc', async () => {
    expect(await store.list()).toEqual([]);

    const older = createProposal({
      title: 'Старое',
      document: createDocument('А'),
    });
    older.updatedAt = '2024-01-01T00:00:00.000Z';
    const newer = createProposal({
      title: 'Новое',
      document: createDocument('Б'),
    });
    newer.updatedAt = '2025-01-01T00:00:00.000Z';
    await store.save(older);
    await store.save(newer);
    expect((await store.list()).map((proposal) => proposal.title)).toEqual([
      'Новое',
      'Старое',
    ]);
  });

  it('игнорирует посторонние файлы в каталоге предложений', async () => {
    const proposal = createProposal({
      title: 'Чистый',
      document: createDocument('Макет'),
    });
    await store.save(proposal);
    await writeFile(
      join(store.proposalsDirectory, 'notes.txt'),
      'не предложение',
    );
    expect(await store.list()).toHaveLength(1);
  });

  it('пишет review request атомарно и читает его обратно', async () => {
    const request = await store.requestReview(
      ['alpha-1', 'beta-2'],
      'Сравнить варианты',
    );
    expect(request.format).toBe('wireframeprompter-review-request');
    expect(request.version).toBe(1);
    expect(request.proposalIds).toEqual(['alpha-1', 'beta-2']);

    const raw = JSON.parse(
      await readFile(store.reviewRequestPath, 'utf8'),
    ) as Record<string, unknown>;
    expect(raw.note).toBe('Сравнить варианты');
    expect(await store.readReviewRequest()).toEqual(request);
  });

  it('возвращает null для отсутствующего или повреждённого review request', async () => {
    expect(await store.readReviewRequest()).toBeNull();
    await store.requestReview(['alpha-1']);
    await writeFile(store.reviewRequestPath, '{broken');
    expect(await store.readReviewRequest()).toBeNull();
    await writeFile(
      store.reviewRequestPath,
      JSON.stringify({ format: 'other', version: 1, proposalIds: [] }),
    );
    expect(await store.readReviewRequest()).toBeNull();
    await writeFile(
      store.reviewRequestPath,
      JSON.stringify({
        format: 'wireframeprompter-review-request',
        version: 1,
        proposalIds: [1, 2],
      }),
    );
    expect(await store.readReviewRequest()).toBeNull();
  });
});

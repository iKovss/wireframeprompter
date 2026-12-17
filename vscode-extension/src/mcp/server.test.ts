import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { decideProposal } from '@wireframeprompter/core';
import { createWireFramePrompterMcpServer } from './server';
import { ProposalStore } from './store';

interface TestToolResult {
  isError?: boolean;
  structuredContent?: Record<string, unknown>;
  content: Array<{ type: string; text?: string }>;
}

function draft(label: string) {
  return {
    name: label,
    width: 800,
    height: 600,
    gridSize: 20,
    elements: [
      { type: 'rectangle', x: 0, y: 0, width: 800, height: 80, label: 'Шапка' },
      { type: 'rectangle', x: 0, y: 80, width: 800, height: 520, label },
    ],
  };
}

describe('MCP layout proposal workflow', () => {
  let directory: string;
  let store: ProposalStore;
  let client: Client;
  let server: ReturnType<typeof createWireFramePrompterMcpServer>;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'wireframeprompter-mcp-'));
    store = new ProposalStore(directory);
    server = createWireFramePrompterMcpServer(store);
    client = new Client({
      name: 'wireframeprompter-test-client',
      version: '1.0.0',
    });
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    await Promise.all([
      client.connect(clientTransport),
      server.connect(serverTransport),
    ]);
  });

  afterEach(async () => {
    await Promise.all([client.close(), server.close()]);
    await rm(directory, { recursive: true, force: true });
  });

  async function call(
    name: string,
    args: Record<string, unknown>,
  ): Promise<TestToolResult> {
    return (await client.callTool({ name, arguments: args })) as TestToolResult;
  }

  it('publishes tools and blocks implementation until the human accepts', async () => {
    const tools = await client.listTools();
    expect(tools.tools.map((tool) => tool.name)).toEqual(
      expect.arrayContaining([
        'create_layout_proposal',
        'compare_layout_proposals',
        'present_layout_proposals',
        'prepare_layout_implementation',
      ]),
    );

    const created = await call('create_layout_proposal', {
      title: 'Вариант А',
      summary: 'Широкая центральная область',
      document: draft('Контент'),
    });
    expect(created.isError).not.toBe(true);
    const proposal = created.structuredContent?.proposal as {
      id: string;
      status: string;
    };
    expect(proposal.status).toBe('draft');
    expect(created.structuredContent?.scheme).toContain('Шапка');

    const blocked = await call('prepare_layout_implementation', {
      proposalId: proposal.id,
    });
    expect(blocked.isError).toBe(true);
    expect(blocked.content[0].text).toContain('Реализация заблокирована');

    const presented = await call('present_layout_proposals', {
      proposalIds: [proposal.id],
      note: 'Проверьте иерархию',
    });
    expect(presented.isError).not.toBe(true);
    expect((await store.readReviewRequest())?.proposalIds).toEqual([
      proposal.id,
    ]);
    expect((await store.get(proposal.id)).status).toBe('in_review');

    const waiting = await call('get_layout_review', {
      proposalId: proposal.id,
    });
    expect(waiting.structuredContent?.canImplement).toBe(false);

    await store.save(
      decideProposal(await store.get(proposal.id), 'accepted', 'Подходит'),
    );
    const ready = await call('prepare_layout_implementation', {
      proposalId: proposal.id,
    });
    expect(ready.isError).not.toBe(true);
    expect(ready.structuredContent?.prompt).not.toContain('Целевая технология');
  });

  it('compares alternatives and detects stale revisions', async () => {
    const first = await call('create_layout_proposal', {
      title: 'А',
      document: draft('Список'),
    });
    const second = await call('create_layout_proposal', {
      title: 'Б',
      document: draft('Карточки'),
    });
    const firstId = (first.structuredContent?.proposal as { id: string }).id;
    const secondId = (second.structuredContent?.proposal as { id: string }).id;
    const groupId = (first.structuredContent?.proposal as { groupId: string })
      .groupId;

    await call('update_layout_proposal', { proposalId: secondId, groupId });
    const comparison = await call('compare_layout_proposals', {
      proposalIds: [firstId, secondId],
    });
    expect(comparison.isError, comparison.content[0].text).not.toBe(true);
    expect(comparison.structuredContent?.proposals).toHaveLength(2);

    const stale = await call('update_layout_proposal', {
      proposalId: firstId,
      expectedRevision: 99,
      summary: 'Устаревшая правка',
    });
    expect(stale.isError).toBe(true);
    expect(stale.content[0].text).toContain('ожидалась ревизия 99');

    const resource = await client.readResource({
      uri: 'wireframeprompter://proposals',
    });
    expect(
      'text' in resource.contents[0] && resource.contents[0].text,
    ).toContain(firstId);
  });
});

import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import {
  createProposal,
  generateScheme,
  reviseProposal,
  type ProposalStatus,
} from '@wireframeprompter/core';
import {
  errorResult,
  previewText,
  proposalData,
  proposalSummary,
} from './presentation';
import {
  densitySchema,
  layoutDraftSchema,
  normalizeDraft,
  proposalIdSchema,
  styleSchema,
} from './schemas';
import type { ProposalStore } from './store';

export function registerProposalTools(
  server: McpServer,
  store: ProposalStore,
): void {
  server.registerTool(
    'create_layout_proposal',
    {
      title: 'Создать предложение макета',
      description:
        'Сохраняет предложение ИИ в .wireframeprompter/proposals и возвращает Unicode-схему, точный JSON и proposal id. Не открывает ревью автоматически.',
      inputSchema: z.object({
        title: z.string().min(1).max(200),
        summary: z.string().max(2000).default(''),
        rationale: z
          .string()
          .max(5000)
          .default('')
          .describe('Why this layout fits the requirements'),
        groupId: proposalIdSchema
          .optional()
          .describe('Reuse to group alternative proposals'),
        document: layoutDraftSchema,
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async (input) => {
      try {
        const proposal = createProposal({
          ...input,
          document: normalizeDraft(input.document),
        });
        await store.save(proposal);
        return {
          content: [
            {
              type: 'text' as const,
              text: `${previewText(proposal)}\n\nСохранено: ${store.filePath(proposal.id)}`,
            },
          ],
          structuredContent: proposalData(store, proposal),
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'update_layout_proposal',
    {
      title: 'Обновить предложение макета',
      description:
        'Обновляет геометрию или описание существующего предложения. При новой геометрии сбрасывает решение пользователя и увеличивает revision.',
      inputSchema: z.object({
        proposalId: proposalIdSchema,
        expectedRevision: z.number().int().positive().optional(),
        title: z.string().min(1).max(200).optional(),
        summary: z.string().max(2000).optional(),
        rationale: z.string().max(5000).optional(),
        groupId: proposalIdSchema.optional(),
        document: layoutDraftSchema
          .optional()
          .describe(
            'Full replacement layout, including the complete elements array',
          ),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async (input) => {
      try {
        const current = await store.get(input.proposalId);
        const next = reviseProposal(
          current,
          {
            title: input.title,
            summary: input.summary,
            rationale: input.rationale,
            groupId: input.groupId,
            document: input.document
              ? normalizeDraft(input.document, current.document)
              : undefined,
          },
          input.expectedRevision,
        );
        await store.save(next);
        return {
          content: [{ type: 'text' as const, text: previewText(next) }],
          structuredContent: proposalData(store, next),
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'list_layout_proposals',
    {
      title: 'Список предложений макета',
      description:
        'Возвращает метаданные предложений без больших документов. Можно фильтровать по группе и статусу.',
      inputSchema: z.object({
        groupId: z.string().optional(),
        status: z
          .enum([
            'draft',
            'in_review',
            'accepted',
            'changes_requested',
            'archived',
          ])
          .optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async (input) => {
      try {
        const proposals = (await store.list()).filter(
          (proposal) =>
            (!input.groupId || proposal.groupId === input.groupId) &&
            (!input.status ||
              proposal.status === (input.status as ProposalStatus)),
        );
        const summaries = proposals.map(proposalSummary);
        return {
          content: [
            {
              type: 'text' as const,
              text: summaries.length
                ? JSON.stringify(summaries, null, 2)
                : 'Предложения не найдены.',
            },
          ],
          structuredContent: { proposals: summaries, count: summaries.length },
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'get_layout_proposal',
    {
      title: 'Получить предложение макета',
      description:
        'Возвращает полный документ, текстовую схему, JSON-геометрию и текущее решение пользователя.',
      inputSchema: z.object({
        proposalId: proposalIdSchema,
        style: styleSchema.optional(),
        density: densitySchema.optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ proposalId, style, density }) => {
      try {
        const proposal = await store.get(proposalId);
        const data = proposalData(store, proposal);
        if (style || density)
          data.scheme = generateScheme(proposal.document, style, density);
        return {
          content: [{ type: 'text' as const, text: previewText(proposal) }],
          structuredContent: data,
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'compare_layout_proposals',
    {
      title: 'Сравнить варианты макета',
      description:
        'Возвращает от 2 до 4 вариантов рядом: схемы, точную геометрию и краткие различия. Используйте перед показом альтернатив пользователю.',
      inputSchema: z.object({
        proposalIds: z.array(proposalIdSchema).min(2).max(4),
        style: styleSchema.default('unicode'),
        density: densitySchema.default(50),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ proposalIds, style, density }) => {
      try {
        if (new Set(proposalIds).size !== proposalIds.length)
          throw new Error('Идентификаторы вариантов не должны повторяться.');
        const proposals = await Promise.all(
          proposalIds.map((id) => store.get(id)),
        );
        const items = proposals.map((proposal) => ({
          ...proposalData(store, proposal),
          scheme: generateScheme(proposal.document, style, density),
        }));
        const text = proposals
          .map((proposal) =>
            [
              `## ${proposal.title} [${proposal.id}]`,
              proposal.summary,
              `Холст: ${proposal.document.width}×${proposal.document.height}; элементов: ${proposal.document.elements.length}`,
              generateScheme(proposal.document, style, density),
            ].join('\n'),
          )
          .join('\n\n');
        return {
          content: [{ type: 'text' as const, text }],
          structuredContent: {
            proposals: items,
            differences: proposals.map((proposal) => ({
              id: proposal.id,
              title: proposal.title,
              canvas: {
                width: proposal.document.width,
                height: proposal.document.height,
              },
              elementCount: proposal.document.elements.length,
              labels: proposal.document.elements
                .map((element) => element.label)
                .filter(Boolean),
            })),
          },
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );
}

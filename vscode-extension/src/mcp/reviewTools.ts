import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import {
  generateLayoutJson,
  generatePrompt,
  generateScheme,
  presentProposals,
  touchDocument,
  type ProposalStatus,
} from '@wireframeprompter/core';
import { errorResult, proposalData } from './presentation';
import { proposalIdSchema } from './schemas';
import type { ProposalStore } from './store';

export function registerReviewTools(
  server: McpServer,
  store: ProposalStore,
): void {
  server.registerTool(
    'present_layout_proposals',
    {
      title: 'Показать предложения пользователю',
      description:
        'Переводит 1–4 варианта в статус in_review и создаёт запрос визуального ревью. Активное расширение VS Code открывает сравнение автоматически; иначе пользователь запускает «WFP: Открыть предложения макетов».',
      inputSchema: z.object({
        proposalIds: z.array(proposalIdSchema).min(1).max(4),
        note: z
          .string()
          .max(3000)
          .default('')
          .describe('Question or guidance for the human reviewer'),
      }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ proposalIds, note }) => {
      try {
        if (new Set(proposalIds).size !== proposalIds.length)
          throw new Error('Идентификаторы вариантов не должны повторяться.');
        const current = await Promise.all(
          proposalIds.map((id) => store.get(id)),
        );
        const proposals = current.map(presentProposals);
        for (const proposal of proposals) await store.save(proposal);
        const request = await store.requestReview(proposalIds, note);
        return {
          content: [
            {
              type: 'text' as const,
              text: [
                `На ревью отправлено вариантов: ${proposals.length}.`,
                'Ожидайте решения пользователя. Не начинайте реализацию, пока выбранный вариант не получит статус accepted.',
                'Если вкладка не открылась: команда VS Code «WFP: Открыть предложения макетов».',
              ].join('\n'),
            },
          ],
          structuredContent: {
            reviewRequest: request,
            reviewRequestPath: store.reviewRequestPath,
            reviewCommand: 'wfp.reviewProposals',
            proposals: proposals.map((proposal) =>
              proposalData(store, proposal),
            ),
            nextAction: 'wait_for_human_review',
          },
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'get_layout_review',
    {
      title: 'Проверить решение пользователя',
      description:
        'Возвращает статус, ревизию и комментарий ревью. accepted разрешает подготовку реализации; changes_requested требует обновить предложение и повторить показ.',
      inputSchema: z.object({ proposalId: proposalIdSchema }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ proposalId }) => {
      try {
        const proposal = await store.get(proposalId);
        const messages: Record<ProposalStatus, string> = {
          draft: 'Вариант ещё не отправлен на ревью.',
          in_review: 'Ожидайте решения пользователя.',
          accepted:
            'Пользователь принял вариант. Можно вызвать prepare_layout_implementation.',
          changes_requested: `Пользователь запросил правки${proposal.feedback?.comment ? `: ${proposal.feedback.comment}` : '.'}`,
          archived: 'Вариант находится в архиве.',
        };
        return {
          content: [{ type: 'text' as const, text: messages[proposal.status] }],
          structuredContent: {
            proposalId,
            status: proposal.status,
            revision: proposal.revision,
            feedback: proposal.feedback ?? null,
            canImplement: proposal.status === 'accepted',
            updatedAt: proposal.updatedAt,
          },
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'prepare_layout_implementation',
    {
      title: 'Подготовить реализацию принятого макета',
      description:
        'Выдаёт финальный промпт, схему и точный JSON только после явного accepted от пользователя. Это контрольная точка между ревью и генерацией кода.',
      inputSchema: z.object({
        proposalId: proposalIdSchema,
        instructions: z
          .string()
          .max(20000)
          .optional()
          .describe('Append implementation requirements'),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ proposalId, instructions }) => {
      try {
        const proposal = await store.get(proposalId);
        if (proposal.status !== 'accepted') {
          throw new Error(
            `Реализация заблокирована: статус ${proposal.status}. Нужно явное решение пользователя accepted.`,
          );
        }
        const document = touchDocument({
          ...proposal.document,
          settings: {
            ...proposal.document.settings,
            instructions:
              instructions ?? proposal.document.settings.instructions,
          },
        });
        const prompt = generatePrompt(document);
        return {
          content: [{ type: 'text' as const, text: prompt }],
          structuredContent: {
            proposalId,
            revision: proposal.revision,
            approvedAt: proposal.feedback?.updatedAt ?? proposal.updatedAt,
            prompt,
            scheme: generateScheme(document),
            layout: JSON.parse(generateLayoutJson(document)) as unknown,
            document,
          },
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );
}

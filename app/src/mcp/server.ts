import { McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import {
  createDocument,
  createId,
  createProposal,
  generateLayoutJson,
  generatePrompt,
  generateScheme,
  presentProposals,
  reviseProposal,
  touchDocument,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalStatus,
} from '../core'
import type { ProposalStore } from './store'

const styleSchema = z.enum(['unicode', 'ascii'])
const densitySchema = z.union([
  z.literal(100), z.literal(75), z.literal(50), z.literal(35), z.literal(25),
])

const elementSchema = z.object({
  id: z.string().min(1).optional().describe('Stable element id; generated when omitted'),
  type: z.enum(['rectangle', 'square', 'line', 'text']),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().nonnegative(),
  height: z.number().finite().nonnegative(),
  x2: z.number().finite().optional().describe('Line end x; other elements ignore it'),
  y2: z.number().finite().optional().describe('Line end y; other elements ignore it'),
  label: z.string().max(500).default(''),
  z: z.number().int().nonnegative().optional(),
  locked: z.boolean().default(false),
})

const layoutDraftSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  width: z.number().positive().max(100000).optional(),
  height: z.number().positive().max(100000).optional(),
  gridSize: z.number().positive().max(1000).optional(),
  showGrid: z.boolean().optional(),
  elements: z.array(elementSchema).max(1000).default([]),
  settings: z.object({
    style: styleSchema.default('unicode'),
    density: densitySchema.default(75),
    language: z.enum(['ru', 'en']).default('ru'),
    target: z.string().max(200).default('HTML + CSS'),
    responsive: z.boolean().default(true),
    instructions: z.string().max(20000).default(''),
  }).optional(),
}).describe('Layout geometry in document points, origin at top-left')

type LayoutDraft = z.infer<typeof layoutDraftSchema>

function normalizeDraft(draft: LayoutDraft, base?: LayoutDocument): LayoutDocument {
  const initial = base ?? createDocument(draft.name)
  return touchDocument({
    ...initial,
    name: draft.name ?? initial.name,
    width: draft.width ?? initial.width,
    height: draft.height ?? initial.height,
    gridSize: draft.gridSize ?? initial.gridSize,
    showGrid: draft.showGrid ?? initial.showGrid,
    elements: draft.elements.map((element, index) => ({
      ...element,
      id: element.id ?? createId(element.type),
      z: element.z ?? index,
      ...(element.type === 'line' ? {
        x2: element.x2 ?? element.x + element.width,
        y2: element.y2 ?? element.y + element.height,
      } : {}),
    })),
    settings: { ...initial.settings, ...draft.settings },
  })
}

function errorResult(error: unknown) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }],
  }
}

function proposalData(store: ProposalStore, proposal: LayoutProposal) {
  return {
    proposal,
    filePath: store.filePath(proposal.id),
    scheme: generateScheme(proposal.document),
    layout: JSON.parse(generateLayoutJson(proposal.document)) as unknown,
  }
}

function proposalSummary(proposal: LayoutProposal) {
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
  }
}

function previewText(proposal: LayoutProposal): string {
  return [
    `${proposal.title} [${proposal.id}]`,
    `Статус: ${proposal.status}; ревизия: ${proposal.revision}`,
    proposal.summary,
    '',
    generateScheme(proposal.document),
  ].filter((line) => line !== undefined).join('\n')
}

export function createWireFramePrompterMcpServer(store: ProposalStore): McpServer {
  const server = new McpServer(
    { name: 'wireframeprompter-layout-proposals', version: '2.0.0' },
    {
      instructions: [
        'Создавайте один или несколько LayoutProposal до реализации интерфейса в коде.',
        'Используйте compare_layout_proposals для сравнения и present_layout_proposals для показа пользователю.',
        'Не генерируйте production-код по варианту, пока get_layout_review не вернёт статус accepted.',
        'Финальную геометрию и промпт получайте через prepare_layout_implementation.',
      ].join(' '),
    },
  )

  server.registerTool(
    'create_layout_proposal',
    {
      title: 'Создать предложение макета',
      description: 'Сохраняет предложение ИИ в .wireframeprompter/proposals и возвращает Unicode-схему, точный JSON и proposal id. Не открывает ревью автоматически.',
      inputSchema: z.object({
        title: z.string().min(1).max(200),
        summary: z.string().max(2000).default(''),
        rationale: z.string().max(5000).default('').describe('Why this layout fits the requirements'),
        groupId: z.string().regex(/^[a-zA-Z0-9-]+$/).optional().describe('Reuse to group alternative proposals'),
        document: layoutDraftSchema,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async (input) => {
      try {
        const proposal = createProposal({ ...input, document: normalizeDraft(input.document) })
        await store.save(proposal)
        return {
          content: [{ type: 'text' as const, text: `${previewText(proposal)}\n\nСохранено: ${store.filePath(proposal.id)}` }],
          structuredContent: proposalData(store, proposal),
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'update_layout_proposal',
    {
      title: 'Обновить предложение макета',
      description: 'Обновляет геометрию или описание существующего предложения. При новой геометрии сбрасывает решение пользователя и увеличивает revision.',
      inputSchema: z.object({
        proposalId: z.string().regex(/^[a-zA-Z0-9-]+$/),
        expectedRevision: z.number().int().positive().optional(),
        title: z.string().min(1).max(200).optional(),
        summary: z.string().max(2000).optional(),
        rationale: z.string().max(5000).optional(),
        groupId: z.string().regex(/^[a-zA-Z0-9-]+$/).optional(),
        document: layoutDraftSchema.optional().describe('Full replacement layout, including the complete elements array'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async (input) => {
      try {
        const current = await store.get(input.proposalId)
        const next = reviseProposal(current, {
          title: input.title,
          summary: input.summary,
          rationale: input.rationale,
          groupId: input.groupId,
          document: input.document ? normalizeDraft(input.document, current.document) : undefined,
        }, input.expectedRevision)
        await store.save(next)
        return {
          content: [{ type: 'text' as const, text: previewText(next) }],
          structuredContent: proposalData(store, next),
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'list_layout_proposals',
    {
      title: 'Список предложений макета',
      description: 'Возвращает метаданные предложений без больших документов. Можно фильтровать по группе и статусу.',
      inputSchema: z.object({
        groupId: z.string().optional(),
        status: z.enum(['draft', 'in_review', 'accepted', 'changes_requested', 'archived']).optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async (input) => {
      try {
        const proposals = (await store.list()).filter((proposal) =>
          (!input.groupId || proposal.groupId === input.groupId) &&
          (!input.status || proposal.status === input.status as ProposalStatus),
        )
        const summaries = proposals.map(proposalSummary)
        return {
          content: [{ type: 'text' as const, text: summaries.length ? JSON.stringify(summaries, null, 2) : 'Предложения не найдены.' }],
          structuredContent: { proposals: summaries, count: summaries.length },
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'get_layout_proposal',
    {
      title: 'Получить предложение макета',
      description: 'Возвращает полный документ, текстовую схему, JSON-геометрию и текущее решение пользователя.',
      inputSchema: z.object({
        proposalId: z.string().regex(/^[a-zA-Z0-9-]+$/),
        style: styleSchema.optional(),
        density: densitySchema.optional(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async ({ proposalId, style, density }) => {
      try {
        const proposal = await store.get(proposalId)
        const data = proposalData(store, proposal)
        if (style || density) data.scheme = generateScheme(proposal.document, style, density)
        return {
          content: [{ type: 'text' as const, text: previewText(proposal) }],
          structuredContent: data,
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'compare_layout_proposals',
    {
      title: 'Сравнить варианты макета',
      description: 'Возвращает от 2 до 4 вариантов рядом: схемы, точную геометрию и краткие различия. Используйте перед показом альтернатив пользователю.',
      inputSchema: z.object({
        proposalIds: z.array(z.string().regex(/^[a-zA-Z0-9-]+$/)).min(2).max(4),
        style: styleSchema.default('unicode'),
        density: densitySchema.default(50),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async ({ proposalIds, style, density }) => {
      try {
        if (new Set(proposalIds).size !== proposalIds.length) throw new Error('Идентификаторы вариантов не должны повторяться.')
        const proposals = await Promise.all(proposalIds.map((id) => store.get(id)))
        const items = proposals.map((proposal) => ({
          ...proposalData(store, proposal),
          scheme: generateScheme(proposal.document, style, density),
        }))
        const text = proposals.map((proposal) => [
          `## ${proposal.title} [${proposal.id}]`,
          proposal.summary,
          `Холст: ${proposal.document.width}×${proposal.document.height}; элементов: ${proposal.document.elements.length}`,
          generateScheme(proposal.document, style, density),
        ].join('\n')).join('\n\n')
        return {
          content: [{ type: 'text' as const, text }],
          structuredContent: {
            proposals: items,
            differences: proposals.map((proposal) => ({
              id: proposal.id,
              title: proposal.title,
              canvas: { width: proposal.document.width, height: proposal.document.height },
              elementCount: proposal.document.elements.length,
              labels: proposal.document.elements.map((element) => element.label).filter(Boolean),
            })),
          },
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'present_layout_proposals',
    {
      title: 'Показать предложения пользователю',
      description: 'Переводит 1–4 варианта в статус in_review и создаёт запрос визуального ревью. Активное расширение VS Code открывает сравнение автоматически; иначе пользователь запускает «WireFramePrompter: Открыть предложения макетов».',
      inputSchema: z.object({
        proposalIds: z.array(z.string().regex(/^[a-zA-Z0-9-]+$/)).min(1).max(4),
        note: z.string().max(3000).default('').describe('Question or guidance for the human reviewer'),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async ({ proposalIds, note }) => {
      try {
        if (new Set(proposalIds).size !== proposalIds.length) throw new Error('Идентификаторы вариантов не должны повторяться.')
        const current = await Promise.all(proposalIds.map((id) => store.get(id)))
        const proposals = current.map(presentProposals)
        for (const proposal of proposals) await store.save(proposal)
        const request = await store.requestReview(proposalIds, note)
        return {
          content: [{ type: 'text' as const, text: [
            `На ревью отправлено вариантов: ${proposals.length}.`,
            'Ожидайте решения пользователя. Не начинайте реализацию, пока выбранный вариант не получит статус accepted.',
            'Если вкладка не открылась: команда VS Code «WireFramePrompter: Открыть предложения макетов».',
          ].join('\n') }],
          structuredContent: {
            reviewRequest: request,
            reviewRequestPath: store.reviewRequestPath,
            reviewCommand: 'wireframeprompter.reviewProposals',
            proposals: proposals.map((proposal) => proposalData(store, proposal)),
            nextAction: 'wait_for_human_review',
          },
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'get_layout_review',
    {
      title: 'Проверить решение пользователя',
      description: 'Возвращает статус, ревизию и комментарий ревью. accepted разрешает подготовку реализации; changes_requested требует обновить предложение и повторить показ.',
      inputSchema: z.object({ proposalId: z.string().regex(/^[a-zA-Z0-9-]+$/) }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async ({ proposalId }) => {
      try {
        const proposal = await store.get(proposalId)
        const messages: Record<ProposalStatus, string> = {
          draft: 'Вариант ещё не отправлен на ревью.',
          in_review: 'Ожидайте решения пользователя.',
          accepted: 'Пользователь принял вариант. Можно вызвать prepare_layout_implementation.',
          changes_requested: `Пользователь запросил правки${proposal.feedback?.comment ? `: ${proposal.feedback.comment}` : '.'}`,
          archived: 'Вариант находится в архиве.',
        }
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
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerTool(
    'prepare_layout_implementation',
    {
      title: 'Подготовить реализацию принятого макета',
      description: 'Выдаёт финальный промпт, схему и точный JSON только после явного accepted от пользователя. Это контрольная точка между ревью и генерацией кода.',
      inputSchema: z.object({
        proposalId: z.string().regex(/^[a-zA-Z0-9-]+$/),
        target: z.string().max(200).optional().describe('Override implementation technology'),
        instructions: z.string().max(20000).optional().describe('Append implementation requirements'),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async ({ proposalId, target, instructions }) => {
      try {
        const proposal = await store.get(proposalId)
        if (proposal.status !== 'accepted') {
          throw new Error(`Реализация заблокирована: статус ${proposal.status}. Нужно явное решение пользователя accepted.`)
        }
        const document = touchDocument({
          ...proposal.document,
          settings: {
            ...proposal.document.settings,
            target: target ?? proposal.document.settings.target,
            instructions: instructions ?? proposal.document.settings.instructions,
          },
        })
        const prompt = generatePrompt(document)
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
        }
      } catch (error) { return errorResult(error) }
    },
  )

  server.registerResource(
    'layout-proposals',
    'wireframeprompter://proposals',
    {
      title: 'Предложения макетов WireFramePrompter',
      description: 'JSON-список предложений и решений пользователя в текущем workspace.',
      mimeType: 'application/json',
    },
    async () => {
      const proposals = (await store.list()).map(proposalSummary)
      return {
        contents: [{
          uri: 'wireframeprompter://proposals',
          mimeType: 'application/json',
          text: JSON.stringify({ proposals }, null, 2),
        }],
      }
    },
  )

  return server
}

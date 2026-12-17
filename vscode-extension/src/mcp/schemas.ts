import * as z from 'zod/v4';
import {
  createDocument,
  createId,
  touchDocument,
  type LayoutDocument,
} from '@wireframeprompter/core';

export const styleSchema = z.enum(['unicode', 'ascii']);
export const densitySchema = z.union([
  z.literal(100),
  z.literal(75),
  z.literal(50),
  z.literal(35),
  z.literal(25),
]);
export const proposalIdSchema = z.string().regex(/^[a-zA-Z0-9-]+$/);

const elementSchema = z.object({
  id: z
    .string()
    .min(1)
    .optional()
    .describe('Stable element id; generated when omitted'),
  type: z.enum(['rectangle', 'square', 'line', 'text']),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().nonnegative(),
  height: z.number().finite().nonnegative(),
  x2: z
    .number()
    .finite()
    .optional()
    .describe('Line end x; other elements ignore it'),
  y2: z
    .number()
    .finite()
    .optional()
    .describe('Line end y; other elements ignore it'),
  label: z.string().max(500).default(''),
  role: z
    .string()
    .max(100)
    .optional()
    .describe(
      'Optional semantic role such as header, navigation, main or dialog',
    ),
  comment: z
    .string()
    .max(5000)
    .optional()
    .describe(
      'Visibility conditions, animation and other implementation details',
    ),
  z: z.number().int().nonnegative().optional(),
  locked: z.boolean().default(false),
});

export const layoutDraftSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    width: z.number().positive().max(100000).optional(),
    height: z.number().positive().max(100000).optional(),
    gridSize: z.number().positive().max(1000).optional(),
    showGrid: z.boolean().optional(),
    elements: z.array(elementSchema).max(1000).default([]),
    settings: z
      .object({
        style: styleSchema.default('unicode'),
        density: densitySchema.default(75),
        language: z.enum(['ru', 'en']).default('ru'),
        target: z.string().max(200).default('HTML + CSS'),
        responsive: z.boolean().default(true),
        includeDimensions: z.boolean().default(true),
        instructions: z.string().max(20000).default(''),
      })
      .optional(),
  })
  .describe('Layout geometry in document points, origin at top-left');

type LayoutDraft = z.infer<typeof layoutDraftSchema>;

export function normalizeDraft(
  draft: LayoutDraft,
  base?: LayoutDocument,
): LayoutDocument {
  const initial = base ?? createDocument(draft.name);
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
      ...(element.type === 'line'
        ? {
            x2: element.x2 ?? element.x + element.width,
            y2: element.y2 ?? element.y + element.height,
          }
        : {}),
    })),
    settings: { ...initial.settings, ...draft.settings },
  });
}

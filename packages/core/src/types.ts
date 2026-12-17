export const DOCUMENT_FORMAT = 'wireframeprompter-layout' as const;
export const DOCUMENT_VERSION = 1 as const;

export type ElementType = 'rectangle' | 'square' | 'line' | 'text';
export type Tool =
  'select' | 'rectangle' | 'square' | 'line' | 'text' | 'button' | 'pan';
export type SchemeStyle = 'unicode' | 'ascii';
export type Density = 100 | 75 | 50 | 35 | 25;
export type PromptLanguage = 'ru' | 'en';

export interface Point {
  x: number;
  y: number;
}

export interface LayoutElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  comment?: string;
  role?: string;
  z: number;
  locked: boolean;
  /** Индекс пастельного цвета цветовой идентификации блоков. */
  colorKey?: number;
  /** Line end point. Other elements use x/y + width/height. */
  x2?: number;
  y2?: number;
}

/** Пастельная палитра цветовой идентификации (та же прозрачность, что у --element). */
export const PASTEL_PALETTE = [
  'oklch(0.9 0.07 25 / 0.88)',
  'oklch(0.9 0.08 60 / 0.88)',
  'oklch(0.9 0.08 110 / 0.88)',
  'oklch(0.9 0.07 160 / 0.88)',
  'oklch(0.9 0.07 200 / 0.88)',
  'oklch(0.9 0.08 250 / 0.88)',
  'oklch(0.9 0.07 290 / 0.88)',
  'oklch(0.9 0.07 330 / 0.88)',
] as const;

export function pastelFill(colorKey: number): string {
  return PASTEL_PALETTE[
    ((colorKey % PASTEL_PALETTE.length) + PASTEL_PALETTE.length) %
      PASTEL_PALETTE.length
  ];
}

/** Прикладные настройки редактора: хранятся отдельно от документа. */
export interface EditorPrefs {
  canvasWidth: number;
  canvasHeight: number;
  gridSize: number;
  sheetBackground: 'theme' | 'light' | 'dark' | 'gray';
  colorCoding: boolean;
  autoSelectTool: boolean;
  rmbRepeatTool: boolean;
}

export const DEFAULT_EDITOR_PREFS: EditorPrefs = {
  canvasWidth: 1920,
  canvasHeight: 1080,
  gridSize: 20,
  sheetBackground: 'theme',
  colorCoding: true,
  autoSelectTool: true,
  rmbRepeatTool: true,
};

export interface ExportSettings {
  style: SchemeStyle;
  density: Density;
  language: PromptLanguage;
  target: string;
  responsive: boolean;
  includeDimensions?: boolean;
  instructions: string;
}

export interface LayoutDocument {
  format: typeof DOCUMENT_FORMAT;
  version: typeof DOCUMENT_VERSION;
  id: string;
  name: string;
  width: number;
  height: number;
  gridSize: number;
  showGrid: boolean;
  elements: LayoutElement[];
  settings: ExportSettings;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedLayout {
  format: 'wfp-layout';
  version: 1;
  document: {
    name: string;
    viewport?: { width: number; height: number };
    coordinateOrigin: 'top-left';
    units: 'document-points';
    responsive: boolean;
  };
  elements: Array<{
    id: string;
    type: ElementType;
    role?: string;
    label: string;
    comment?: string;
    bounds: { x: number; y: number; width?: number; height?: number };
    zIndex: number;
    end?: Point;
  }>;
}

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

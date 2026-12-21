import type {
  EditorPrefs,
  LayoutDocument,
  Point,
  ResizeHandle,
  Tool,
} from '@/core';

export interface EditorCanvasProps {
  document: LayoutDocument;
  selection: string[];
  tool: Tool;
  zoom: number;
  prefs: EditorPrefs;
  lastDrawingTool: Tool;
  onSelectionChange: (ids: string[]) => void;
  onChange: (document: LayoutDocument, transient?: boolean) => void;
  onFinishTransient: (original: LayoutDocument) => void;
  onZoomChange: (zoom: number) => void;
  onCursorChange: (point: Point) => void;
  onEditLabel: (id: string) => void;
  onEditComment: (id: string) => void;
  onToolChange: (tool: Tool) => void;
}

export type CanvasAction =
  | {
      kind: 'draw';
      start: Point;
      original: LayoutDocument;
      id: string;
      square: boolean;
    }
  | { kind: 'move'; start: Point; original: LayoutDocument; ids: string[] }
  | {
      kind: 'resize';
      original: LayoutDocument;
      id: string;
      handle: ResizeHandle;
    }
  | { kind: 'marquee'; start: Point; original: LayoutDocument }
  | { kind: 'pan'; start: Point; pan: Point };

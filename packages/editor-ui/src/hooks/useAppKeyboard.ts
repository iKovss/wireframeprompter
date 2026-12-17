import { useEffect } from 'react';
import { moveElements, type LayoutDocument, type Tool } from '@/core';
import { tools } from '@/components/tools';
import { t } from '@/i18n';
import type { HostAdapter } from '@/platform/host';
import type { useDocumentHistory } from './useDocumentHistory';

interface KeyboardOptions {
  document: LayoutDocument;
  selection: string[];
  reviewOpen: boolean;
  hydrated: boolean;
  host: HostAdapter;
  history: ReturnType<typeof useDocumentHistory>;
  copySelection: (selection: string[]) => void;
  pasteSelection: () => void;
  duplicateSelection: () => void;
  removeSelection: () => void;
  setTool: (tool: Tool) => void;
  setSelection: (ids: string[]) => void;
  setInspectorOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  setReviewOpen: (open: boolean) => void;
  showNotice: (message: string) => void;
}

export function useAppKeyboard({
  document,
  selection,
  reviewOpen,
  hydrated,
  host,
  history,
  copySelection,
  pasteSelection,
  duplicateSelection,
  removeSelection,
  setTool,
  setSelection,
  setInspectorOpen,
  setHelpOpen,
  setReviewOpen,
  showNotice,
}: KeyboardOptions): void {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const editing =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        target.isContentEditable;
      const mod = event.ctrlKey || event.metaKey;
      if (reviewOpen) {
        if (event.key === 'Escape') setReviewOpen(false);
        return;
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        host.save(document, true);
        if (host.mode === 'browser') showNotice(t('app.savedBrowser'));
        return;
      }
      if (editing || !hydrated) return;
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) history.redo();
        else history.undo();
      } else if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        history.redo();
      } else if (mod && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        copySelection(selection);
      } else if (mod && event.key.toLowerCase() === 'v') {
        event.preventDefault();
        pasteSelection();
      } else if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        duplicateSelection();
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        removeSelection();
      } else if (event.key === 'Escape') {
        setSelection([]);
        setInspectorOpen(false);
        setHelpOpen(false);
      } else if (event.key.startsWith('Arrow') && selection.length) {
        event.preventDefault();
        const distance = document.gridSize * (event.shiftKey ? 5 : 1);
        const dx =
          event.key === 'ArrowLeft'
            ? -distance
            : event.key === 'ArrowRight'
              ? distance
              : 0;
        const dy =
          event.key === 'ArrowUp'
            ? -distance
            : event.key === 'ArrowDown'
              ? distance
              : 0;
        history.commit(moveElements(document, selection, dx, dy));
      } else if (!mod) {
        const matched = tools.find(
          (item) => item.shortcut.toLowerCase() === event.key.toLowerCase(),
        );
        if (matched) setTool(matched.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    copySelection,
    document,
    duplicateSelection,
    history,
    host,
    hydrated,
    pasteSelection,
    removeSelection,
    reviewOpen,
    selection,
    setHelpOpen,
    setInspectorOpen,
    setReviewOpen,
    setSelection,
    setTool,
    showNotice,
  ]);
}

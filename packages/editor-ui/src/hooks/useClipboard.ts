import { useCallback, useRef, useState } from 'react';
import {
  createId,
  touchDocument,
  type LayoutDocument,
  type LayoutElement,
} from '@/core';
import { t } from '@/i18n';

export function useClipboard(
  document: LayoutDocument,
  commit: (document: LayoutDocument) => void,
  setSelection: (ids: string[]) => void,
  showNotice: (message: string) => void,
) {
  const clipboardRef = useRef<LayoutElement[]>([]);
  const [clipboardCount, setClipboardCount] = useState(0);

  const copySelection = useCallback(
    (selection: string[]) => {
      clipboardRef.current = document.elements.filter((element) =>
        selection.includes(element.id),
      );
      setClipboardCount(clipboardRef.current.length);
      if (clipboardRef.current.length)
        showNotice(t('clip.copied', { count: clipboardRef.current.length }));
    },
    [document, showNotice],
  );

  const pasteSelection = useCallback(() => {
    if (!clipboardRef.current.length) return;
    const copies = clipboardRef.current.map((element, index) => ({
      ...element,
      id: createId(element.type),
      x: element.x + document.gridSize,
      y: element.y + document.gridSize,
      ...(element.type === 'line'
        ? {
            x2: (element.x2 ?? element.x) + document.gridSize,
            y2: (element.y2 ?? element.y) + document.gridSize,
          }
        : {}),
      z: document.elements.length + index,
    }));
    commit(
      touchDocument({
        ...document,
        elements: [...document.elements, ...copies],
      }),
    );
    setSelection(copies.map((element) => element.id));
  }, [commit, document, setSelection]);

  return { clipboardCount, copySelection, pasteSelection };
}

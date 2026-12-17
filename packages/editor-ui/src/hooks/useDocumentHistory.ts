import { useCallback, useState } from 'react';
import type { LayoutDocument } from '@/core';

interface HistoryState {
  past: LayoutDocument[];
  present: LayoutDocument;
  future: LayoutDocument[];
}

export function useDocumentHistory(initial: LayoutDocument) {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: initial,
    future: [],
  });

  const commit = useCallback((document: LayoutDocument) => {
    setHistory((current) => {
      if (current.present === document) return current;
      return {
        past: [...current.past.slice(-79), current.present],
        present: document,
        future: [],
      };
    });
  }, []);

  const transient = useCallback((document: LayoutDocument) => {
    setHistory((current) => ({ ...current, present: document }));
  }, []);

  const finishTransient = useCallback((original: LayoutDocument) => {
    setHistory((current) => {
      if (current.present === original) return current;
      return {
        past: [...current.past.slice(-79), original],
        present: current.present,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((current) => {
      const previous = current.past.at(-1);
      if (!previous) return current;
      return {
        past: current.past.slice(0, -1),
        present: previous,
        future: [current.present, ...current.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((current) => {
      const next = current.future[0];
      if (!next) return current;
      return {
        past: [...current.past, current.present],
        present: next,
        future: current.future.slice(1),
      };
    });
  }, []);

  const reset = useCallback((document: LayoutDocument) => {
    setHistory({ past: [], present: document, future: [] });
  }, []);

  return {
    document: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    commit,
    transient,
    finishTransient,
    undo,
    redo,
    reset,
  };
}

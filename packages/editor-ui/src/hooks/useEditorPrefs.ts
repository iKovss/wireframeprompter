import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_EDITOR_PREFS, type EditorPrefs } from '@/core';

const PREFS_STORAGE_KEY = 'wireframeprompter.editor-settings.v2';

function loadPrefs(): EditorPrefs {
  try {
    const stored = JSON.parse(
      localStorage.getItem(PREFS_STORAGE_KEY) ?? '{}',
    ) as Partial<EditorPrefs>;
    return { ...DEFAULT_EDITOR_PREFS, ...stored };
  } catch {
    return DEFAULT_EDITOR_PREFS;
  }
}

/** Прикладные настройки редактора с автосохранением в localStorage. */
export function useEditorPrefs(): [EditorPrefs, (prefs: EditorPrefs) => void] {
  const [prefs, setPrefs] = useState<EditorPrefs>(loadPrefs);
  useEffect(() => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);
  const update = useCallback((next: EditorPrefs) => setPrefs(next), []);
  return [prefs, update];
}

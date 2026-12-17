import { useEffect, useState } from 'react';

/** Временное панорамирование по удержанию пробела (пока не редактируется поле ввода). */
export function useSpacePan(): boolean {
  const [spacePan, setSpacePan] = useState(false);
  useEffect(() => {
    const isEditing = (target: EventTarget | null) => {
      const element = target as HTMLElement | null;
      return (
        !!element &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) ||
          element.isContentEditable)
      );
    };
    const press = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || isEditing(event.target)) return;
      event.preventDefault();
      setSpacePan(true);
    };
    const release = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpacePan(false);
    };
    const reset = () => setSpacePan(false);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', reset);
    };
  }, []);
  return spacePan;
}

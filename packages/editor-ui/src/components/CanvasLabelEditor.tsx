import { useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';
import type { LayoutElement } from '@/core';

interface CanvasLabelEditorProps {
  element: LayoutElement;
  onSave: (label: string) => void;
  onCancel: () => void;
}

export function CanvasLabelEditor({
  element,
  onSave,
  onCancel,
}: CanvasLabelEditorProps) {
  const [value, setValue] = useState(element.label);
  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const finish = (save: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (save) onSave(value);
    else onCancel();
  };

  return (
    <foreignObject
      x={element.x + 2}
      y={element.y + 2}
      width={Math.max(140, element.width)}
      height={Math.max(32, Math.min(44, element.height))}
    >
      <input
        ref={inputRef}
        className="canvas-inline-label"
        aria-label={t('canvas.labelAria')}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => finish(true)}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            finish(true);
          } else if (event.key === 'Escape') {
            event.preventDefault();
            finish(false);
          }
        }}
      />
    </foreignObject>
  );
}

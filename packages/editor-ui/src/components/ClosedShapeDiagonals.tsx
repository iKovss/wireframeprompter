import type { LayoutElement } from '@/core';

export function ClosedShapeDiagonals({
  element,
  className,
}: {
  element: LayoutElement;
  className: string;
}) {
  if (element.type !== 'rectangle' && element.type !== 'square') return null;
  return (
    <>
      <line
        className={className}
        x1={element.x}
        y1={element.y}
        x2={element.x + element.width}
        y2={element.y + element.height}
      />
      <line
        className={className}
        x1={element.x + element.width}
        y1={element.y}
        x2={element.x}
        y2={element.y + element.height}
      />
    </>
  );
}

import { useMemo, useRef, type ReactNode, type UIEvent } from 'react';
import { t } from '@/i18n';

const jsonToken =
  /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?)|\b(true|false|null)\b/g;

function highlightJsonLine(line: string, row: number): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of line.matchAll(jsonToken)) {
    if (match.index > last) parts.push(line.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(
        <span
          key={index++}
          className={match[2] ? 'syntax-key' : 'syntax-string'}
        >
          {match[1]}
        </span>,
      );
      if (match[2]) parts.push(match[2]);
    } else {
      parts.push(
        <span key={index++} className="syntax-number">
          {match[0]}
        </span>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return <span key={row}>{parts}</span>;
}

function highlightPrompt(value: string): ReactNode[] {
  let inFence = false;
  let fenceIsJson = false;
  return value.split('\n').map((line, row) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('```')) {
      fenceIsJson = !inFence && trimmed.slice(3).trim().startsWith('json');
      inFence = !inFence;
      return (
        <span key={row} className="syntax-fence">
          {line}
          {'\n'}
        </span>
      );
    }
    if (inFence && fenceIsJson)
      return (
        <span key={row}>
          {highlightJsonLine(line, row)}
          {'\n'}
        </span>
      );
    if (trimmed.startsWith('#'))
      return (
        <span key={row} className="syntax-heading">
          {line}
          {'\n'}
        </span>
      );
    return (
      <span key={row}>
        {line}
        {'\n'}
      </span>
    );
  });
}

interface OutputPanelProps {
  value: string;
  onChange: (value: string) => void;
}

export function OutputPanel({ value, onChange }: OutputPanelProps) {
  const highlightRef = useRef<HTMLPreElement>(null);
  const highlighted = useMemo(() => highlightPrompt(value), [value]);
  const syncScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const pre = highlightRef.current;
    if (!pre) return;
    pre.scrollTop = event.currentTarget.scrollTop;
    pre.scrollLeft = event.currentTarget.scrollLeft;
  };
  return (
    <section className="prompt-panel" aria-label={t('output.ready')}>
      <div className="output-editor-wrap">
        <pre
          ref={highlightRef}
          className="output-editor output-highlight"
          aria-hidden="true"
        >
          {highlighted}
        </pre>
        <textarea
          className="output-editor output-input"
          aria-label={t('output.aria')}
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onScroll={syncScroll}
        />
      </div>
    </section>
  );
}

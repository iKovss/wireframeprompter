import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clipboard,
  Download,
  Lock,
  MessageSquareText,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import type { HostAdapter } from '@/platform/host';
import {
  elementBounds,
  generateScheme,
  reorderElements,
  touchDocument,
  type LayoutDocument,
  type LayoutElement,
} from '@/core';
import { t } from '@/i18n';

function selectedSchemeBounds(
  document: LayoutDocument,
  element: LayoutElement,
) {
  const bounds = elementBounds(element);
  const cols = Math.max(
    12,
    Math.round((document.width / document.gridSize) * 2),
  );
  const rows = Math.max(6, Math.round(document.height / document.gridSize));
  const cell = (x: number, y: number) => ({
    col: Math.max(
      0,
      Math.min(cols - 1, Math.round((x / document.width) * (cols - 1))),
    ),
    row: Math.max(
      0,
      Math.min(rows - 1, Math.round((y / document.height) * (rows - 1))),
    ),
  });
  const start = cell(bounds.x, bounds.y);
  const end = cell(bounds.x + bounds.width, bounds.y + bounds.height);
  return { left: start.col, right: end.col, top: start.row, bottom: end.row };
}

interface InspectorProps {
  document: LayoutDocument;
  selection: string[];
  view: 'draw' | 'prompt';
  focusLabelId: string | null;
  focusCommentId: string | null;
  prompt: string;
  promptEdited: boolean;
  host: HostAdapter;
  onPromptReset: () => void;
  onChange: (document: LayoutDocument) => void;
  onDelete: () => void;
  onNotice: (message: string, tone?: 'info' | 'error') => void;
}

export function Inspector({
  document,
  selection,
  view,
  focusLabelId,
  focusCommentId,
  prompt,
  promptEdited,
  host,
  onPromptReset,
  onChange,
  onDelete,
  onNotice,
}: InspectorProps) {
  const labelRef = useRef<HTMLInputElement>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const selected = document.elements.filter((element) =>
    selection.includes(element.id),
  );
  const element = selected.length === 1 ? selected[0] : undefined;
  const scheme = generateScheme(
    {
      ...document,
      elements: document.elements.map((item) => ({ ...item, label: '' })),
    },
    document.settings.style,
    100,
  );
  const schemeStyle = {
    '--scheme-characters': Math.max(
      1,
      ...scheme.split('\n').map((line) => line.length),
    ),
  } as CSSProperties;
  const highlighted =
    element && view === 'draw'
      ? selectedSchemeBounds(document, element)
      : undefined;

  useEffect(() => {
    if (focusLabelId && element?.id === focusLabelId) {
      labelRef.current?.focus();
      labelRef.current?.select();
    }
  }, [focusLabelId, element?.id]);

  useEffect(() => {
    if (focusCommentId && element?.id === focusCommentId) {
      commentRef.current?.focus();
      commentRef.current?.select();
    }
  }, [focusCommentId, element?.id]);

  const patchDocument = (patch: Partial<LayoutDocument>) =>
    onChange(touchDocument({ ...document, ...patch }));
  const patchSettings = (patch: Partial<LayoutDocument['settings']>) =>
    onChange(
      touchDocument({
        ...document,
        settings: { ...document.settings, ...patch },
      }),
    );
  const patchElement = (patch: Partial<typeof element>) => {
    if (!element) return;
    onChange(
      touchDocument({
        ...document,
        elements: document.elements.map((item) =>
          item.id === element.id ? { ...item, ...patch } : item,
        ),
      }),
    );
  };

  const savePrompt = (extension: 'txt' | 'md') => {
    host.saveOutput(
      prompt,
      extension,
      `${document.name || t('insp.defaultName')}-prompt`,
    );
    if (host.mode === 'browser') onNotice(t('insp.fileReady', { extension }));
  };
  const copyPrompt = async () => {
    const success = await host.copy(prompt);
    if (!success) {
      onNotice(t('insp.copyUnavailable'), 'error');
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
    onNotice(t('insp.promptCopied'));
  };

  return (
    <div className="inspector-content">
      {view === 'draw' && (
        <>
          <section className="inspector-section">
            <div className="section-heading">
              <h2>{t('insp.layout')}</h2>
              <span>
                {t('insp.elementsCount', { count: document.elements.length })}
              </span>
            </div>
            <label className="field-label">
              <span>{t('insp.name')}</span>
              <input
                value={document.name}
                onChange={(event) =>
                  patchDocument({ name: event.target.value })
                }
              />
            </label>
            <div className="field-grid">
              <label className="field-label">
                <span>{t('insp.width')}</span>
                <input
                  type="number"
                  min="100"
                  max="5000"
                  step="20"
                  value={document.width}
                  onChange={(event) =>
                    patchDocument({
                      width: Math.max(100, Number(event.target.value)),
                    })
                  }
                />
              </label>
              <label className="field-label">
                <span>{t('insp.height')}</span>
                <input
                  type="number"
                  min="100"
                  max="5000"
                  step="20"
                  value={document.height}
                  onChange={(event) =>
                    patchDocument({
                      height: Math.max(100, Number(event.target.value)),
                    })
                  }
                />
              </label>
            </div>
            <div className="inline-fields">
              <label className="field-label compact-field">
                <span>{t('insp.grid')}</span>
                <select
                  value={document.gridSize}
                  onChange={(event) =>
                    patchDocument({ gridSize: Number(event.target.value) })
                  }
                >
                  {[5, 10, 20, 40].map((size) => (
                    <option key={size} value={size}>
                      {size} pt
                    </option>
                  ))}
                </select>
              </label>
              <label className="check-control">
                <input
                  type="checkbox"
                  checked={document.showGrid}
                  onChange={(event) =>
                    patchDocument({ showGrid: event.target.checked })
                  }
                />
                <span>{t('insp.showGrid')}</span>
              </label>
            </div>
          </section>
          <section className="inspector-section properties-section">
            <div className="section-heading">
              <h2>{t('insp.properties')}</h2>
              {selected.length > 0 && (
                <span>{t('insp.selected', { count: selected.length })}</span>
              )}
            </div>
            {!element ? (
              <p className="inspector-hint">
                {selected.length > 1
                  ? t('insp.hintGroup')
                  : t('insp.hintEmpty')}
              </p>
            ) : (
              <>
                <label className="field-label">
                  <span>{t('insp.label')}</span>
                  <input
                    ref={labelRef}
                    value={element.label}
                    placeholder={t('insp.labelPlaceholder')}
                    onChange={(event) =>
                      patchElement({ label: event.target.value })
                    }
                  />
                </label>
                <label className="field-label">
                  <span>{t('insp.comment')}</span>
                  <textarea
                    ref={commentRef}
                    rows={4}
                    value={element.comment ?? ''}
                    placeholder={t('insp.commentPlaceholder')}
                    onChange={(event) =>
                      patchElement({ comment: event.target.value })
                    }
                  />
                </label>
                <label className="field-label">
                  <span>{t('insp.role')}</span>
                  <input
                    value={element.role ?? ''}
                    placeholder={t('insp.rolePlaceholder')}
                    onChange={(event) =>
                      patchElement({ role: event.target.value || undefined })
                    }
                  />
                </label>
                <div className="field-grid">
                  {(['x', 'y', 'width', 'height'] as const).map((key) => (
                    <label className="field-label" key={key}>
                      <span>
                        {
                          {
                            x: 'X',
                            y: 'Y',
                            width: t('insp.width'),
                            height: t('insp.height'),
                          }[key]
                        }
                      </span>
                      <input
                        type="number"
                        step={document.gridSize}
                        min={
                          key === 'width' || key === 'height' ? 0 : undefined
                        }
                        value={Math.round(element[key] * 100) / 100}
                        onChange={(event) =>
                          patchElement({ [key]: Number(event.target.value) })
                        }
                        disabled={element.locked}
                      />
                    </label>
                  ))}
                </div>
                {element.type === 'line' && (
                  <div className="field-grid">
                    <label className="field-label">
                      <span>{t('insp.endX')}</span>
                      <input
                        type="number"
                        value={element.x2 ?? element.x}
                        onChange={(event) =>
                          patchElement({ x2: Number(event.target.value) })
                        }
                      />
                    </label>
                    <label className="field-label">
                      <span>{t('insp.endY')}</span>
                      <input
                        type="number"
                        value={element.y2 ?? element.y}
                        onChange={(event) =>
                          patchElement({ y2: Number(event.target.value) })
                        }
                      />
                    </label>
                  </div>
                )}
                <div className="property-actions">
                  <button
                    className="button secondary"
                    onClick={() => patchElement({ locked: !element.locked })}
                  >
                    {element.locked ? <Unlock size={16} /> : <Lock size={16} />}
                    {element.locked ? t('insp.unlock') : t('insp.lock')}
                  </button>
                </div>
              </>
            )}
            {selected.length > 0 && (
              <>
                <div className="layer-actions" aria-label={t('insp.layers')}>
                  <button
                    className="button subtle"
                    onClick={() =>
                      onChange(reorderElements(document, selection, 'front'))
                    }
                  >
                    <ArrowUp size={16} />
                    {t('insp.toFront')}
                  </button>
                  <button
                    className="button subtle"
                    onClick={() =>
                      onChange(reorderElements(document, selection, 'back'))
                    }
                  >
                    <ArrowDown size={16} />
                    {t('insp.toBack')}
                  </button>
                </div>
                <button
                  className="button danger-outline full-width"
                  onClick={onDelete}
                >
                  {t('insp.deleteSelected')}
                </button>
              </>
            )}
          </section>
        </>
      )}
      <section className="inspector-section export-settings">
        <div className="section-heading">
          <h2>{t('insp.output')}</h2>
          {promptEdited && (
            <button
              className="icon-button"
              title={t('insp.resetEdits')}
              aria-label={t('insp.resetEdits')}
              onClick={onPromptReset}
            >
              <RotateCcw size={15} />
            </button>
          )}
        </div>
        {view === 'draw' && (
          <>
            <div
              className="segmented-control"
              aria-label={t('insp.schemeStyle')}
            >
              <button
                className={
                  document.settings.style === 'unicode' ? 'active' : ''
                }
                onClick={() => patchSettings({ style: 'unicode' })}
              >
                Unicode
              </button>
              <button
                className={document.settings.style === 'ascii' ? 'active' : ''}
                onClick={() => patchSettings({ style: 'ascii' })}
              >
                ASCII
              </button>
            </div>
            <div className="scheme-wrap">
              <pre className="inspector-scheme" style={schemeStyle}>
                {scheme.split('\n').map((line, row) => {
                  const selected =
                    highlighted &&
                    row >= highlighted.top &&
                    row <= highlighted.bottom;
                  return (
                    <span className="scheme-line" key={row}>
                      {selected ? (
                        <>
                          {line.slice(0, highlighted.left)}
                          <span className="scheme-selected">
                            {line.slice(
                              highlighted.left,
                              highlighted.right + 1,
                            )}
                          </span>
                          {line.slice(highlighted.right + 1)}
                        </>
                      ) : (
                        line
                      )}
                    </span>
                  );
                })}
              </pre>
            </div>
          </>
        )}
        {view === 'prompt' && (
          <>
            <label className="check-control standalone-check">
              <input
                type="checkbox"
                checked={document.settings.includeDimensions === false}
                onChange={(event) =>
                  patchSettings({ includeDimensions: !event.target.checked })
                }
              />
              <span>{t('insp.noDimensions')}</span>
            </label>
            <div className="prompt-export-actions">
              <button
                className="button secondary compact"
                onClick={() => savePrompt('txt')}
              >
                <Download size={14} />
                .txt
              </button>
              <button
                className="button secondary compact"
                onClick={() => savePrompt('md')}
              >
                <Download size={14} />
                .md
              </button>
              <button className="button secondary compact" onClick={copyPrompt}>
                {copied ? <Check size={14} /> : <Clipboard size={14} />}
                {copied ? t('insp.copied') : t('insp.copy')}
              </button>
            </div>
            {host.mode === 'vscode' && (
              <button
                className="button secondary full-width chat-action"
                onClick={() => host.insertChat(prompt)}
              >
                <MessageSquareText size={16} />
                {t('insp.insertChat')}
              </button>
            )}
          </>
        )}
        <label className="check-control standalone-check">
          <input
            type="checkbox"
            checked={document.settings.responsive}
            onChange={(event) =>
              patchSettings({ responsive: event.target.checked })
            }
          />
          <span>{t('insp.responsive')}</span>
        </label>
      </section>
    </div>
  );
}

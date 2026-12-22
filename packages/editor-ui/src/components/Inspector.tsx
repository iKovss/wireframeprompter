import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  Clipboard,
  Download,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react';
import type { HostAdapter } from '@/platform/host';
import { touchDocument, type LayoutDocument } from '@/core';
import { t } from '@/i18n';
import { InspectorLayoutSection } from './InspectorLayoutSection';
import { InspectorPropertiesSection } from './InspectorPropertiesSection';
import { inspectorScheme, selectedSchemeBounds } from './inspectorUtils';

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
  const scheme = inspectorScheme(document);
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
          <InspectorLayoutSection
            document={document}
            patchDocument={patchDocument}
          />
          <InspectorPropertiesSection
            document={document}
            selected={selected}
            element={element}
            labelRef={labelRef}
            commentRef={commentRef}
            onChange={onChange}
            onDelete={onDelete}
          />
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

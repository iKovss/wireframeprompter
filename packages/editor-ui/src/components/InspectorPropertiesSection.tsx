import type { RefObject } from 'react';
import { ArrowDown, ArrowUp, Lock, Unlock } from 'lucide-react';
import {
  reorderElements,
  touchDocument,
  type LayoutDocument,
  type LayoutElement,
} from '@/core';
import { t } from '@/i18n';

interface InspectorPropertiesSectionProps {
  document: LayoutDocument;
  selected: LayoutElement[];
  element: LayoutElement | undefined;
  labelRef: RefObject<HTMLInputElement | null>;
  commentRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (document: LayoutDocument) => void;
  onDelete: () => void;
}

export function InspectorPropertiesSection({
  document,
  selected,
  element,
  labelRef,
  commentRef,
  onChange,
  onDelete,
}: InspectorPropertiesSectionProps) {
  const selection = selected.map((item) => item.id);
  const patchElement = (patch: Partial<LayoutElement>) => {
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

  return (
    <section className="inspector-section properties-section">
      <div className="section-heading">
        <h2>{t('insp.properties')}</h2>
        {selected.length > 0 && (
          <span>{t('insp.selected', { count: selected.length })}</span>
        )}
      </div>
      {!element ? (
        <p className="inspector-hint">
          {selected.length > 1 ? t('insp.hintGroup') : t('insp.hintEmpty')}
        </p>
      ) : (
        <>
          <label className="field-label">
            <span>{t('insp.label')}</span>
            <input
              ref={labelRef}
              value={element.label}
              placeholder={t('insp.labelPlaceholder')}
              onChange={(event) => patchElement({ label: event.target.value })}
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
                  min={key === 'width' || key === 'height' ? 0 : undefined}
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
  );
}

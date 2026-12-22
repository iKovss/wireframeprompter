import type { LayoutDocument } from '@/core';
import { t } from '@/i18n';

interface InspectorLayoutSectionProps {
  document: LayoutDocument;
  patchDocument: (patch: Partial<LayoutDocument>) => void;
}

export function InspectorLayoutSection({
  document,
  patchDocument,
}: InspectorLayoutSectionProps) {
  return (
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
          onChange={(event) => patchDocument({ name: event.target.value })}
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
  );
}

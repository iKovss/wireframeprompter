import { FilePlus2, X } from 'lucide-react';
import { t, type StringKey } from '@/i18n';

const shortcuts: Array<[StringKey, StringKey]> = [
  ['sc.keys', 'sc.tools'],
  ['sc.spaceKey', 'sc.spacePan'],
  ['sc.undoKey', 'sc.undo'],
  ['sc.redoKey', 'sc.redo'],
  ['sc.clipboardKey', 'sc.copyPasteDuplicate'],
  ['sc.arrowsKey', 'sc.arrows'],
  ['sc.shiftArrowsKey', 'sc.shiftArrows'],
  ['sc.altKey', 'sc.altDraw'],
  ['sc.shiftResizeKey', 'sc.shiftResize'],
  ['sc.deleteKey', 'sc.delete'],
  ['sc.escKey', 'sc.esc'],
];

interface AppDialogsProps {
  newDialogOpen: boolean;
  helpOpen: boolean;
  onNewDialogClose: () => void;
  onHelpClose: () => void;
  onNewProject: () => void;
}

export function AppDialogs({
  newDialogOpen,
  helpOpen,
  onNewDialogClose,
  onHelpClose,
  onNewProject,
}: AppDialogsProps) {
  return (
    <>
      {newDialogOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onNewDialogClose();
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-title"
          >
            <button
              className="icon-button modal-close"
              aria-label={t('dialog.close')}
              onClick={onNewDialogClose}
            >
              <X size={18} />
            </button>
            <span className="modal-icon">
              <FilePlus2 size={22} />
            </span>
            <h2 id="new-title">{t('dialog.newTitle')}</h2>
            <p>{t('dialog.newText')}</p>
            <div className="modal-actions">
              <button className="button secondary" onClick={onNewDialogClose}>
                {t('dialog.cancel')}
              </button>
              <button className="button primary" onClick={onNewProject}>
                {t('dialog.create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {helpOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onHelpClose();
          }}
        >
          <div
            className="modal shortcuts-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
          >
            <button
              className="icon-button modal-close"
              aria-label={t('dialog.close')}
              onClick={onHelpClose}
            >
              <X size={18} />
            </button>
            <h2 id="help-title">{t('header.shortcuts')}</h2>
            <div className="shortcut-list">
              {shortcuts.map(([keys, description]) => (
                <div key={keys}>
                  <kbd>{t(keys)}</kbd>
                  <span>{t(description)}</span>
                </div>
              ))}
            </div>
            <button className="button primary full-width" onClick={onHelpClose}>
              {t('dialog.gotIt')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

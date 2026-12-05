import { CircleHelp, FilePlus2, X } from 'lucide-react'

const shortcuts = [
  ['V / R / Q / L / T', 'Инструменты'],
  ['Ctrl/Cmd + Z', 'Отменить'],
  ['Ctrl/Cmd + Shift + Z', 'Повторить'],
  ['Ctrl/Cmd + C / V / D', 'Копировать / вставить / дублировать'],
  ['Стрелки', 'Переместить на шаг сетки'],
  ['Shift + стрелки', 'Переместить на 5 шагов'],
  ['Alt при рисовании', 'Отключить привязку'],
  ['Shift при resize', 'Сохранить пропорции'],
  ['Delete', 'Удалить выделение'],
  ['Esc', 'Снять выделение'],
]

interface AppDialogsProps {
  newDialogOpen: boolean
  helpOpen: boolean
  onNewDialogClose: () => void
  onHelpClose: () => void
  onNewProject: () => void
}

export function AppDialogs({ newDialogOpen, helpOpen, onNewDialogClose, onHelpClose, onNewProject }: AppDialogsProps) {
  return (
    <>
      {newDialogOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onNewDialogClose() }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-title">
            <button className="icon-button modal-close" aria-label="Закрыть" onClick={onNewDialogClose}><X size={18} /></button>
            <span className="modal-icon"><FilePlus2 size={22} /></span>
            <h2 id="new-title">Создать новый макет?</h2>
            <p>Текущий проект будет заменён. Предварительно экспортируйте его, если хотите сохранить отдельной копией.</p>
            <div className="modal-actions">
              <button className="button secondary" onClick={onNewDialogClose}>Отмена</button>
              <button className="button primary" onClick={onNewProject}>Создать</button>
            </div>
          </div>
        </div>
      )}
      {helpOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onHelpClose() }}>
          <div className="modal shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button className="icon-button modal-close" aria-label="Закрыть" onClick={onHelpClose}><X size={18} /></button>
            <CircleHelp size={24} className="help-icon" />
            <h2 id="help-title">Быстрая работа</h2>
            <div className="shortcut-list">
              {shortcuts.map(([keys, description]) => <div key={keys}><kbd>{keys}</kbd><span>{description}</span></div>)}
            </div>
            <button className="button primary full-width" onClick={onHelpClose}>Понятно</button>
          </div>
        </div>
      )}
    </>
  )
}

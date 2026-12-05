import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Braces,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardPaste,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  Grid2X2,
  Hand,
  Keyboard,
  LayoutTemplate,
  LockKeyhole,
  Minus,
  Moon,
  MousePointer2,
  Plus,
  Redo2,
  Save,
  Slash,
  Square,
  Sun,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react'
import { EditorCanvas } from '@/components/EditorCanvas'
import { Inspector } from '@/components/Inspector'
import { OutputPanel } from '@/components/OutputPanel'
import { ProposalReview } from '@/components/ProposalReview'
import { useDocumentHistory } from '@/hooks/useDocumentHistory'
import { createBrowserHost, createVsCodeHost, type HostAdapter, type HostMessage } from '@/platform/host'
import {
  createDocument,
  createExample,
  createId,
  decideProposal,
  deleteElements,
  duplicateElements,
  generatePrompt,
  moveElements,
  touchDocument,
  type LayoutDocument,
  type LayoutElement,
  type LayoutProposal,
  type ProposalDecision,
  type Tool,
} from '@/core'

const tools: Array<{ id: Tool; label: string; shortLabel: string; shortcut: string; icon: typeof MousePointer2 }> = [
  { id: 'select', label: 'Выделение', shortLabel: 'Выбор', shortcut: 'V', icon: MousePointer2 },
  { id: 'rectangle', label: 'Прямоугольник', shortLabel: 'Блок', shortcut: 'R', icon: Square },
  { id: 'square', label: 'Квадрат', shortLabel: 'Квадрат', shortcut: 'Q', icon: Grid2X2 },
  { id: 'line', label: 'Линия', shortLabel: 'Линия', shortcut: 'L', icon: Slash },
  { id: 'text', label: 'Текст', shortLabel: 'Текст', shortcut: 'T', icon: Type },
  { id: 'pan', label: 'Панорамирование', shortLabel: 'Рука', shortcut: 'H', icon: Hand },
]

export default function App() {
  const host = useMemo<HostAdapter>(() => {
    if (window.acquireVsCodeApi) return createVsCodeHost()
    return createBrowserHost((document) => window.dispatchEvent(new CustomEvent('wireframeprompter-import', { detail: document })))
  }, [])
  const history = useDocumentHistory(createExample())
  const { document } = history
  const resetDocument = history.reset
  const commitDocument = history.commit
  const transientDocument = history.transient
  const [tool, setTool] = useState<Tool>('select')
  const [selection, setSelection] = useState<string[]>([])
  const [zoom, setZoom] = useState(() => window.innerWidth < 768 ? 1.8 : 1)
  const [canvasKey, setCanvasKey] = useState(0)
  const [mobileView, setMobileView] = useState<'editor' | 'result'>('editor')
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [focusLabelId, setFocusLabelId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ message: string; tone: 'info' | 'error' } | null>(null)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved')
  const [hydrated, setHydrated] = useState(false)
  const [newDialogOpen, setNewDialogOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    (localStorage.getItem('wireframeprompter.theme') ?? localStorage.getItem('karkas.theme')) === 'dark' ? 'dark' : 'light',
  )
  const clipboardRef = useRef<LayoutElement[]>([])
  const [clipboardCount, setClipboardCount] = useState(0)
  const [proposals, setProposals] = useState<LayoutProposal[]>([])
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewNote, setReviewNote] = useState('')

  const showNotice = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setNotice({ message, tone })
    window.setTimeout(() => setNotice(null), 2800)
  }, [])

  const importDocument = useCallback((next: LayoutDocument) => {
    resetDocument(next)
    setSelection([])
    setCanvasKey((key) => key + 1)
    showNotice(`Проект «${next.name}» открыт`)
  }, [resetDocument, showNotice])

  useEffect(() => {
    let active = true
    const importListener = (event: CustomEvent<LayoutDocument>) => importDocument(event.detail)
    window.addEventListener('wireframeprompter-import', importListener as EventListener)
    const unsubscribe = host.subscribe((message: HostMessage) => {
      if (!active) return
      if (message.type === 'projectLoaded') {
        importDocument(message.document)
        setHydrated(true)
      } else if (message.type === 'saved') {
        setSaveStatus('saved')
        if (message.filePath) showNotice('Проект сохранён в workspace')
      } else if (message.type === 'notice') {
        showNotice(message.message, message.tone)
      } else if (message.type === 'insertDone') {
        showNotice('Промпт вставлен в активный редактор')
      } else if (message.type === 'theme') {
        setTheme(message.theme)
      } else if (message.type === 'proposalsLoaded') {
        setProposals(message.proposals)
        setReviewNote(message.note ?? '')
        if (message.proposals.length) setReviewOpen(true)
        else showNotice('В workspace пока нет предложений макетов')
      } else if (message.type === 'proposalUpdated') {
        setProposals((current) => current.map((proposal) => proposal.id === message.proposal.id ? message.proposal : proposal))
      }
    })
    host.loadInitial().then((initial) => {
      if (!active) return
      if (initial) {
        resetDocument(initial)
        setSelection([])
        setCanvasKey((key) => key + 1)
      }
      if (host.mode === 'browser') setHydrated(true)
      else window.setTimeout(() => active && setHydrated(true), 1800)
    }).catch((error: Error) => {
      showNotice(error.message, 'error')
      setHydrated(true)
    })
    void host.loadProposals().then((stored) => {
      if (active && stored.length) setProposals(stored)
    }).catch(() => undefined)
    return () => {
      active = false
      window.removeEventListener('wireframeprompter-import', importListener as EventListener)
      unsubscribe()
    }
  }, [host, importDocument, resetDocument, showNotice])

  useEffect(() => {
    window.document.documentElement.dataset.theme = theme
    localStorage.setItem('wireframeprompter.theme', theme)
    localStorage.removeItem('karkas.theme')
  }, [theme])

  useEffect(() => {
    if (!hydrated) return
    const savingTimer = window.setTimeout(() => setSaveStatus('saving'), 0)
    const timer = window.setTimeout(() => {
      host.save(document)
      setSaveStatus('saved')
    }, 800)
    return () => {
      window.clearTimeout(savingTimer)
      window.clearTimeout(timer)
    }
  }, [document, host, hydrated])

  const updateDocument = useCallback((next: LayoutDocument, transient = false) => {
    if (transient) transientDocument(next)
    else commitDocument(next)
  }, [commitDocument, transientDocument])

  const removeSelection = useCallback(() => {
    if (!selection.length) return
    history.commit(deleteElements(document, selection))
    setSelection([])
  }, [document, history, selection])

  const duplicateSelection = useCallback(() => {
    if (!selection.length) return
    const result = duplicateElements(document, selection)
    history.commit(result.document)
    setSelection(result.ids)
  }, [document, history, selection])

  const copySelection = useCallback(() => {
    clipboardRef.current = document.elements.filter((element) => selection.includes(element.id))
    setClipboardCount(clipboardRef.current.length)
    if (clipboardRef.current.length) showNotice(`Скопировано элементов: ${clipboardRef.current.length}`)
  }, [document, selection, showNotice])

  const pasteSelection = useCallback(() => {
    if (!clipboardRef.current.length) return
    const copies = clipboardRef.current.map((element, index) => ({
      ...element,
      id: createId(element.type),
      x: element.x + document.gridSize,
      y: element.y + document.gridSize,
      ...(element.type === 'line' ? {
        x2: (element.x2 ?? element.x) + document.gridSize,
        y2: (element.y2 ?? element.y) + document.gridSize,
      } : {}),
      z: document.elements.length + index,
    }))
    history.commit(touchDocument({ ...document, elements: [...document.elements, ...copies] }))
    setSelection(copies.map((element) => element.id))
  }, [document, history])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const editing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable
      const mod = event.ctrlKey || event.metaKey
      if (reviewOpen) {
        if (event.key === 'Escape') setReviewOpen(false)
        return
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault()
        host.save(document, true)
        if (host.mode === 'browser') showNotice('Проект сохранён в этом браузере')
        return
      }
      if (editing || !hydrated) return
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) history.redo()
        else history.undo()
      } else if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        history.redo()
      } else if (mod && event.key.toLowerCase() === 'c') {
        event.preventDefault()
        copySelection()
      } else if (mod && event.key.toLowerCase() === 'v') {
        event.preventDefault()
        pasteSelection()
      } else if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        duplicateSelection()
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        removeSelection()
      } else if (event.key === 'Escape') {
        setSelection([])
        setInspectorOpen(false)
        setHelpOpen(false)
      } else if (event.key.startsWith('Arrow') && selection.length) {
        event.preventDefault()
        const distance = document.gridSize * (event.shiftKey ? 5 : 1)
        const dx = event.key === 'ArrowLeft' ? -distance : event.key === 'ArrowRight' ? distance : 0
        const dy = event.key === 'ArrowUp' ? -distance : event.key === 'ArrowDown' ? distance : 0
        history.commit(moveElements(document, selection, dx, dy))
      } else if (!mod) {
        const matched = tools.find((item) => item.shortcut.toLowerCase() === event.key.toLowerCase())
        if (matched) setTool(matched.id)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [copySelection, document, duplicateSelection, history, host, hydrated, pasteSelection, removeSelection, reviewOpen, selection, showNotice])

  const newProject = () => {
    history.reset(createDocument())
    setSelection([])
    setTool('rectangle')
    setNewDialogOpen(false)
    setCanvasKey((key) => key + 1)
  }

  const openExample = () => {
    history.reset(createExample())
    setSelection([])
    setCanvasKey((key) => key + 1)
    showNotice('Пример загружен')
  }

  const editLabel = (id: string) => {
    setSelection([id])
    setFocusLabelId(id)
    setInspectorOpen(true)
    window.setTimeout(() => setFocusLabelId(null), 100)
  }

  const reviewProposal = (proposal: LayoutProposal, decision: ProposalDecision, comment: string) => {
    const updated = decideProposal(proposal, decision, comment)
    setProposals((current) => current.map((item) => item.id === updated.id ? updated : item))
    host.reviewProposal(proposal.id, decision, comment)
    showNotice(decision === 'accepted' ? 'Макет принят. Решение доступно ИИ-агенту.' : 'Замечания переданы ИИ-агенту.')
  }

  const copyProposalPrompt = (proposal: LayoutProposal) => {
    void host.copy(generatePrompt(proposal.document)).then((success) => {
      showNotice(success ? 'Промпт принятого макета скопирован' : 'Не удалось скопировать промпт', success ? 'info' : 'error')
    })
  }

  const openProposalInEditor = (proposal: LayoutProposal) => {
    importDocument(proposal.document)
    setReviewOpen(false)
  }

  return (
    <div className={`app-shell mode-${host.mode} ${reviewOpen ? 'is-reviewing' : ''}`}>
      <header className="app-header">
        <div className="brand" aria-label="WireFramePrompter">
          <span className="brand-mark"><Braces size={20} /></span>
          <span className="brand-name">WireFramePrompter</span>
          <span className="brand-caption">{reviewOpen ? 'ИИ → ревью' : 'макет → промпт'}</span>
        </div>
        <div className="header-project">
          <input aria-label="Название проекта" value={document.name} onChange={(event) => history.commit(touchDocument({ ...document, name: event.target.value }))} />
          <span className={`save-state ${saveStatus}`}>
            {saveStatus === 'saved' ? <Check size={13} /> : <span className="saving-dot" />}
            {saveStatus === 'saved' ? (host.mode === 'browser' ? 'В браузере' : 'В workspace') : 'Сохранение'}
          </span>
        </div>
        <div className="header-actions">
          <button aria-label="Предложения макетов" className={`button subtle proposals-button ${proposals.length ? 'has-proposals' : ''}`} onClick={() => proposals.length ? setReviewOpen(true) : showNotice('Предложения появятся здесь после вызова MCP-инструмента present_layout_proposals')}><GitCompareArrows size={16} /><span>Предложения</span>{proposals.length > 0 && <b>{proposals.length}</b>}</button>
          <button className="button subtle new-button" onClick={() => document.elements.length ? setNewDialogOpen(true) : newProject()}><FilePlus2 size={16} /><span>Новый</span></button>
          <button className="button subtle open-button" onClick={host.pickProject}><FolderOpen size={16} /><span>Открыть</span></button>
          <details className="project-menu">
            <summary className="button subtle"><span>Ещё</span><ChevronDown size={15} /></summary>
            <div className="menu-popover">
              <button onClick={openExample}><LayoutTemplate size={16} />Открыть пример</button>
              <button onClick={() => host.exportProject(document)}><Download size={16} />Экспорт проекта</button>
              <button onClick={() => setHelpOpen(true)}><Keyboard size={16} />Горячие клавиши</button>
            </div>
          </details>
          <span className="header-divider" />
          <button className="icon-button" disabled={!history.canUndo} title="Отменить (Ctrl+Z)" aria-label="Отменить" onClick={history.undo}><Undo2 size={17} /></button>
          <button className="icon-button" disabled={!history.canRedo} title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить" onClick={history.redo}><Redo2 size={17} /></button>
          <button className="icon-button theme-button" title="Переключить тему" aria-label="Переключить тему" onClick={() => setTheme((value) => value === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button>
          <button className="button primary save-button" onClick={() => { host.save(document, true); if (host.mode === 'browser') showNotice('Проект сохранён в этом браузере') }}><Save size={16} /><span>Сохранить</span></button>
        </div>
      </header>

      {reviewOpen && proposals.length ? (
        <ProposalReview
          proposals={proposals}
          note={reviewNote}
          onClose={() => setReviewOpen(false)}
          onDecision={reviewProposal}
          onExport={host.exportProposal}
          onCopyPrompt={copyProposalPrompt}
          onOpenEditor={openProposalInEditor}
        />
      ) : (
      <>
      <div className="mobile-view-switch" role="tablist" aria-label="Область приложения">
        <button role="tab" aria-selected={mobileView === 'editor'} className={mobileView === 'editor' ? 'active' : ''} onClick={() => setMobileView('editor')}>Редактор</button>
        <button role="tab" aria-selected={mobileView === 'result'} className={mobileView === 'result' ? 'active' : ''} onClick={() => setMobileView('result')}>Результат</button>
      </div>

      <main className={`workbench mobile-${mobileView}`}>
        <nav className="tool-rail" aria-label="Инструменты рисования">
          {tools.map((item) => {
            const Icon = item.icon
            return <button key={item.id} className={`tool-button ${tool === item.id ? 'active' : ''}`} title={`${item.label} (${item.shortcut})`} aria-label={item.label} aria-pressed={tool === item.id} onClick={() => setTool(item.id)}><Icon size={19} /><span className="tool-label-full">{item.label}</span><span className="tool-label-short">{item.shortLabel}</span><kbd>{item.shortcut}</kbd></button>
          })}
          <span className="rail-divider" />
          <button className="tool-button mobile-properties" onClick={() => setInspectorOpen(true)}><LockKeyhole size={19} /><span>Свойства</span></button>
        </nav>

        <section className="editor-area" aria-label="Редактор макета">
          <EditorCanvas
            key={canvasKey}
            document={document}
            selection={selection}
            tool={tool}
            zoom={zoom}
            onSelectionChange={setSelection}
            onChange={updateDocument}
            onFinishTransient={history.finishTransient}
            onZoomChange={setZoom}
            onEditLabel={editLabel}
          />
          <div className="editor-toolbar">
            <div className="zoom-controls">
              <button className="icon-button" aria-label="Уменьшить масштаб" onClick={() => setZoom((value) => Math.max(0.35, value - 0.1))}><Minus size={16} /></button>
              <button className="zoom-value" onClick={() => { setZoom(window.innerWidth < 768 ? 1.8 : 1); setCanvasKey((key) => key + 1) }} title="Вписать макет">{Math.round(zoom * 100)}%</button>
              <button className="icon-button" aria-label="Увеличить масштаб" onClick={() => setZoom((value) => Math.min(3, value + 0.1))}><Plus size={16} /></button>
            </div>
            <div className="selection-actions">
              <button className="icon-button" disabled={!selection.length} title="Копировать" aria-label="Копировать элементы" onClick={copySelection}><Copy size={16} /></button>
              <button className="icon-button" disabled={!clipboardCount} title="Вставить" aria-label="Вставить элементы" onClick={pasteSelection}><ClipboardPaste size={16} /></button>
              <button className="icon-button" disabled={!selection.length} title="Удалить" aria-label="Удалить выбранное" onClick={removeSelection}><Trash2 size={16} /></button>
              <button className="button subtle inspector-open" onClick={() => setInspectorOpen(true)}>Свойства</button>
            </div>
          </div>
        </section>

        <aside className={`inspector ${inspectorOpen ? 'is-open' : ''}`} aria-label="Инспектор свойств">
          <div className="drawer-header">
            <strong>Настройки</strong>
            <button className="icon-button" aria-label="Закрыть настройки" onClick={() => setInspectorOpen(false)}><X size={18} /></button>
          </div>
          <Inspector document={document} selection={selection} focusLabelId={focusLabelId} onChange={history.commit} onDelete={removeSelection} />
        </aside>
        {inspectorOpen && <button className="drawer-backdrop" aria-label="Закрыть настройки" onClick={() => setInspectorOpen(false)} />}

        <OutputPanel document={document} host={host} onNotice={showNotice} />
      </main>
      </>
      )}

      {notice && <div className={`toast ${notice.tone}`} role="status">{notice.message}</div>}

      {newDialogOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNewDialogOpen(false) }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-title">
            <button className="icon-button modal-close" aria-label="Закрыть" onClick={() => setNewDialogOpen(false)}><X size={18} /></button>
            <span className="modal-icon"><FilePlus2 size={22} /></span>
            <h2 id="new-title">Создать новый макет?</h2>
            <p>Текущий проект будет заменён. Предварительно экспортируйте его, если хотите сохранить отдельной копией.</p>
            <div className="modal-actions">
              <button className="button secondary" onClick={() => setNewDialogOpen(false)}>Отмена</button>
              <button className="button primary" onClick={newProject}>Создать</button>
            </div>
          </div>
        </div>
      )}

      {helpOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setHelpOpen(false) }}>
          <div className="modal shortcuts-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button className="icon-button modal-close" aria-label="Закрыть" onClick={() => setHelpOpen(false)}><X size={18} /></button>
            <CircleHelp size={24} className="help-icon" />
            <h2 id="help-title">Быстрая работа</h2>
            <div className="shortcut-list">
              {[['V / R / Q / L / T', 'Инструменты'], ['Ctrl/Cmd + Z', 'Отменить'], ['Ctrl/Cmd + Shift + Z', 'Повторить'], ['Ctrl/Cmd + C / V / D', 'Копировать / вставить / дублировать'], ['Стрелки', 'Переместить на шаг сетки'], ['Shift + стрелки', 'Переместить на 5 шагов'], ['Alt при рисовании', 'Отключить привязку'], ['Shift при resize', 'Сохранить пропорции'], ['Delete', 'Удалить выделение'], ['Esc', 'Снять выделение']].map(([keys, description]) => <div key={keys}><kbd>{keys}</kbd><span>{description}</span></div>)}
            </div>
            <button className="button primary full-width" onClick={() => setHelpOpen(false)}>Понятно</button>
          </div>
        </div>
      )}
    </div>
  )
}

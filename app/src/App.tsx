import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppDialogs } from '@/components/AppDialogs'
import { AppHeader } from '@/components/AppHeader'
import { EditorWorkspace } from '@/components/EditorWorkspace'
import { ProposalReview } from '@/components/ProposalReview'
import { useAppKeyboard } from '@/hooks/useAppKeyboard'
import { useClipboard } from '@/hooks/useClipboard'
import { useDocumentHistory } from '@/hooks/useDocumentHistory'
import { createBrowserHost, createVsCodeHost, type HostAdapter, type HostMessage } from '@/platform/host'
import {
  createDocument,
  createExample,
  decideProposal,
  deleteElements,
  duplicateElements,
  generatePrompt,
  touchDocument,
  type LayoutDocument,
  type LayoutProposal,
  type ProposalDecision,
  type Tool,
} from '@/core'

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

  const { clipboardCount, copySelection, pasteSelection } = useClipboard(document, history.commit, setSelection, showNotice)

  useAppKeyboard({
    document,
    selection,
    reviewOpen,
    hydrated,
    host,
    history,
    copySelection,
    pasteSelection,
    duplicateSelection,
    removeSelection,
    setTool,
    setSelection,
    setInspectorOpen,
    setHelpOpen,
    setReviewOpen,
    showNotice,
  })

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

  const saveProject = () => {
    host.save(document, true)
    if (host.mode === 'browser') showNotice('Проект сохранён в этом браузере')
  }

  return (
    <div className={`app-shell mode-${host.mode} ${reviewOpen ? 'is-reviewing' : ''}`}>
      <AppHeader
        document={document}
        host={host}
        reviewOpen={reviewOpen}
        proposalsCount={proposals.length}
        saveStatus={saveStatus}
        theme={theme}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onNameChange={(name) => history.commit(touchDocument({ ...document, name }))}
        onReviewOpen={() => setReviewOpen(true)}
        onNew={() => document.elements.length ? setNewDialogOpen(true) : newProject()}
        onOpenExample={openExample}
        onHelpOpen={() => setHelpOpen(true)}
        onUndo={history.undo}
        onRedo={history.redo}
        onThemeToggle={() => setTheme((value) => value === 'light' ? 'dark' : 'light')}
        onSave={saveProject}
        onEmptyReview={() => showNotice('Предложения появятся здесь после вызова MCP-инструмента present_layout_proposals')}
      />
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
        <EditorWorkspace
          document={document}
          host={host}
          selection={selection}
          tool={tool}
          zoom={zoom}
          canvasKey={canvasKey}
          mobileView={mobileView}
          inspectorOpen={inspectorOpen}
          focusLabelId={focusLabelId}
          clipboardCount={clipboardCount}
          onMobileViewChange={setMobileView}
          onToolChange={setTool}
          onInspectorOpen={setInspectorOpen}
          onSelectionChange={setSelection}
          onChange={updateDocument}
          onCommit={history.commit}
          onFinishTransient={history.finishTransient}
          onZoomChange={setZoom}
          onResetZoom={() => { setZoom(window.innerWidth < 768 ? 1.8 : 1); setCanvasKey((key) => key + 1) }}
          onEditLabel={editLabel}
          onCopy={() => copySelection(selection)}
          onPaste={pasteSelection}
          onDelete={removeSelection}
          onNotice={showNotice}
        />
      )}
      {notice && <div className={`toast ${notice.tone}`} role="status">{notice.message}</div>}
      <AppDialogs
        newDialogOpen={newDialogOpen}
        helpOpen={helpOpen}
        onNewDialogClose={() => setNewDialogOpen(false)}
        onHelpClose={() => setHelpOpen(false)}
        onNewProject={newProject}
      />
    </div>
  )
}

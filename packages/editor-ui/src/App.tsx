import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppDialogs } from '@/components/AppDialogs';
import { AppHeader } from '@/components/AppHeader';
import { EditorWorkspace } from '@/components/EditorWorkspace';
import { ProjectsSidebar } from '@/components/ProjectsSidebar';
import { ProposalReview } from '@/components/ProposalReview';
import { useAppKeyboard } from '@/hooks/useAppKeyboard';
import { useClipboard } from '@/hooks/useClipboard';
import { useDocumentHistory } from '@/hooks/useDocumentHistory';
import { useEditorPrefs } from '@/hooks/useEditorPrefs';
import { useProposalActions } from '@/hooks/useProposalActions';
import type { HostAdapter, HostMessage, ProjectRef } from '@/platform/host';
import { t, uiLanguage } from '@/i18n';
import {
  createDocument,
  createExample,
  deleteElements,
  duplicateElements,
  touchDocument,
  type LayoutDocument,
  type LayoutProposal,
  type Tool,
} from '@/core';

export default function App({ host }: { host: HostAdapter }) {
  const history = useDocumentHistory(createExample(uiLanguage));
  const storedDocument = history.document;
  const document = useMemo<LayoutDocument>(
    () => ({
      ...storedDocument,
      settings: {
        ...storedDocument.settings,
        density: 100,
        language: uiLanguage,
      },
    }),
    [storedDocument],
  );
  const resetDocument = history.reset;
  const commitDocument = history.commit;
  const transientDocument = history.transient;
  const [tool, setToolState] = useState<Tool>('select');
  const [lastDrawingTool, setLastDrawingTool] = useState<Tool>('rectangle');
  const changeTool = useCallback((next: Tool) => {
    if (['rectangle', 'square', 'line', 'text', 'button'].includes(next))
      setLastDrawingTool(next);
    setToolState(next);
  }, []);
  const [prefs, setPrefs] = useEditorPrefs();
  const [selection, setSelection] = useState<string[]>([]);
  const [zoom, setZoom] = useState(() => (window.innerWidth < 768 ? 1.8 : 1));
  const [canvasKey, setCanvasKey] = useState(0);
  const [view, setView] = useState<'draw' | 'prompt'>('draw');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [focusLabelId, setFocusLabelId] = useState<string | null>(null);
  const [focusCommentId, setFocusCommentId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    message: string;
    tone: 'info' | 'error';
  } | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [hydrated, setHydrated] = useState(false);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    (localStorage.getItem('wireframeprompter.theme') ??
      localStorage.getItem('karkas.theme')) === 'dark'
      ? 'dark'
      : 'light',
  );
  const [proposals, setProposals] = useState<LayoutProposal[]>([]);
  const [projectsPanel, setProjectsPanel] = useState<{
    projects: ProjectRef[];
    currentFileName?: string;
  }>({ projects: [] });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewNote, setReviewNote] = useState('');

  const showNotice = useCallback(
    (message: string, tone: 'info' | 'error' = 'info') => {
      setNotice({ message, tone });
      window.setTimeout(() => setNotice(null), 2800);
    },
    [],
  );

  const importDocument = useCallback(
    (next: LayoutDocument) => {
      resetDocument(next);
      setSelection([]);
      setCanvasKey((key) => key + 1);
      showNotice(t('app.projectOpened', { name: next.name }));
    },
    [resetDocument, showNotice],
  );

  useEffect(() => {
    let active = true;
    const importListener = (event: CustomEvent<LayoutDocument>) =>
      importDocument(event.detail);
    window.addEventListener(
      'wireframeprompter-import',
      importListener as EventListener,
    );
    const unsubscribe = host.subscribe((message: HostMessage) => {
      if (!active) return;
      if (message.type === 'projectLoaded') {
        importDocument(message.document);
        setHydrated(true);
      } else if (message.type === 'saved') {
        setSaveStatus('saved');
        if (message.filePath) showNotice(t('app.savedToWorkspace'));
      } else if (message.type === 'notice') {
        showNotice(message.message, message.tone);
      } else if (message.type === 'insertDone') {
        showNotice(t('app.promptInserted'));
      } else if (message.type === 'theme') {
        setTheme(message.theme);
      } else if (message.type === 'proposalsLoaded') {
        setProposals(message.proposals);
        setReviewNote(message.note ?? '');
        if (message.proposals.length) setReviewOpen(true);
        else showNotice(t('app.noProposals'));
      } else if (message.type === 'projectsListed')
        setProjectsPanel({
          projects: message.projects,
          currentFileName: message.currentFileName,
        });
      else if (message.type === 'proposalUpdated') {
        setProposals((current) =>
          current.map((proposal) =>
            proposal.id === message.proposal.id ? message.proposal : proposal,
          ),
        );
      }
    });
    host
      .loadInitial()
      .then((initial) => {
        if (!active) return;
        if (initial) {
          resetDocument(initial);
          setSelection([]);
          setCanvasKey((key) => key + 1);
        }
        if (host.mode === 'browser') setHydrated(true);
        else window.setTimeout(() => active && setHydrated(true), 1800);
      })
      .catch((error: Error) => {
        showNotice(error.message, 'error');
        setHydrated(true);
      });
    void host
      .loadProposals()
      .then((stored) => {
        if (active && stored.length) setProposals(stored);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      window.removeEventListener(
        'wireframeprompter-import',
        importListener as EventListener,
      );
      unsubscribe();
    };
  }, [host, importDocument, resetDocument, showNotice]);

  useEffect(() => {
    window.document.documentElement.dataset.theme = theme;
    localStorage.setItem('wireframeprompter.theme', theme);
    localStorage.removeItem('karkas.theme');
  }, [theme]);

  useEffect(() => {
    if (!hydrated) return;
    const savingTimer = window.setTimeout(() => setSaveStatus('saving'), 0);
    const timer = window.setTimeout(() => {
      host.save(document);
      setSaveStatus('saved');
    }, 800);
    return () => {
      window.clearTimeout(savingTimer);
      window.clearTimeout(timer);
    };
  }, [document, host, hydrated]);

  const updateDocument = useCallback(
    (next: LayoutDocument, transient = false) => {
      if (transient) transientDocument(next);
      else commitDocument(next);
    },
    [commitDocument, transientDocument],
  );

  const removeSelection = useCallback(() => {
    if (!selection.length) return;
    history.commit(deleteElements(document, selection));
    setSelection([]);
  }, [document, history, selection]);

  const duplicateSelection = useCallback(() => {
    if (!selection.length) return;
    const result = duplicateElements(document, selection);
    history.commit(result.document);
    setSelection(result.ids);
  }, [document, history, selection]);

  const { copySelection, pasteSelection } = useClipboard(
    document,
    history.commit,
    setSelection,
    showNotice,
  );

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
    setTool: changeTool,
    setSelection,
    setInspectorOpen,
    setHelpOpen,
    setReviewOpen,
    showNotice,
  });

  const newProject = () => {
    history.reset(
      createDocument(t('doc.newName'), {
        width: prefs.canvasWidth,
        height: prefs.canvasHeight,
        gridSize: prefs.gridSize,
      }),
    );
    setSelection([]);
    changeTool('rectangle');
    setNewDialogOpen(false);
    setCanvasKey((key) => key + 1);
  };

  const openExample = () => {
    history.reset(createExample(uiLanguage));
    setSelection([]);
    setCanvasKey((key) => key + 1);
    showNotice(t('app.exampleLoaded'));
  };

  const editLabel = (id: string) => {
    setSelection([id]);
    setFocusLabelId(id);
    setInspectorOpen(true);
    window.setTimeout(() => setFocusLabelId(null), 100);
  };

  const editComment = (id: string) => {
    setSelection([id]);
    setFocusCommentId(id);
    setInspectorOpen(true);
    window.setTimeout(() => setFocusCommentId(null), 100);
  };

  const { reviewProposal, copyProposalPrompt, openProposalInEditor } =
    useProposalActions({
      host,
      importDocument: (proposal) => importDocument(proposal.document),
      showNotice,
      setProposals,
      setReviewOpen,
    });

  const saveProject = () => {
    host.save(document, true);
    if (host.mode === 'browser') showNotice(t('app.savedBrowser'));
  };

  return (
    <div
      className={`app-shell mode-${host.mode} ${reviewOpen ? 'is-reviewing' : ''}`}
    >
      <AppHeader
        document={document}
        host={host}
        reviewOpen={reviewOpen}
        proposalsCount={proposals.length}
        saveStatus={saveStatus}
        theme={theme}
        view={view}
        tool={tool}
        prefs={prefs}
        onNameChange={(name) =>
          history.commit(touchDocument({ ...document, name }))
        }
        onReviewOpen={() => setReviewOpen(true)}
        onNew={() =>
          document.elements.length ? setNewDialogOpen(true) : newProject()
        }
        onOpenExample={openExample}
        onHelpOpen={() => setHelpOpen(true)}
        onToolChange={changeTool}
        onThemeToggle={() =>
          setTheme((value) => (value === 'light' ? 'dark' : 'light'))
        }
        onSave={saveProject}
        onPrefsChange={setPrefs}
      />
      <div className="app-body">
        {host.mode === 'vscode' && (
          <ProjectsSidebar
            projects={projectsPanel.projects}
            currentFileName={projectsPanel.currentFileName}
            onOpen={host.openProjectFile}
          />
        )}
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
            view={view}
            inspectorOpen={inspectorOpen}
            focusLabelId={focusLabelId}
            focusCommentId={focusCommentId}
            prefs={prefs}
            lastDrawingTool={lastDrawingTool}
            onViewChange={setView}
            onInspectorOpen={setInspectorOpen}
            onSelectionChange={setSelection}
            onChange={updateDocument}
            onCommit={history.commit}
            onFinishTransient={history.finishTransient}
            onZoomChange={setZoom}
            onResetZoom={() => {
              setZoom(window.innerWidth < 768 ? 1.8 : 1);
              setCanvasKey((key) => key + 1);
            }}
            onEditLabel={editLabel}
            onEditComment={editComment}
            onDelete={removeSelection}
            onNotice={showNotice}
            onToolChange={changeTool}
          />
        )}
      </div>
      {notice && (
        <div className={`toast ${notice.tone}`} role="status">
          {notice.message}
        </div>
      )}
      <AppDialogs
        newDialogOpen={newDialogOpen}
        helpOpen={helpOpen}
        onNewDialogClose={() => setNewDialogOpen(false)}
        onHelpClose={() => setHelpOpen(false)}
        onNewProject={newProject}
      />
    </div>
  );
}

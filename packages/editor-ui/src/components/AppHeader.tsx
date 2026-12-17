import { useEffect, useRef } from 'react';
import {
  FilePlus2,
  FolderOpen,
  Hand,
  Keyboard,
  LayoutTemplate,
  Moon,
  MousePointer2,
  RectangleHorizontal,
  RefreshCw,
  Save,
  Settings,
  Slash,
  Square,
  Sun,
  Type,
} from 'lucide-react';
import { HeaderToolSelect } from '@/components/HeaderToolSelect';
import { WireFrameLogo } from '@/components/WireFrameLogo';
import { t } from '@/i18n';
import type { EditorPrefs, LayoutDocument, Tool } from '@/core';
import type { HostAdapter } from '@/platform/host';

const cursorTools = [
  { value: 'select' as Tool, label: t('tool.select'), icon: MousePointer2 },
  { value: 'pan' as Tool, label: t('tool.pan'), icon: Hand },
];
const drawingTools = [
  { value: 'text' as Tool, label: t('tool.textBlock'), icon: Type },
  {
    value: 'button' as Tool,
    label: t('tool.button'),
    icon: RectangleHorizontal,
  },
  { value: 'line' as Tool, label: t('tool.line'), icon: Slash },
];
const canvasPresets: Array<[number, number]> = [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [960, 640],
];
const sheetOptions = [
  { value: 'theme', label: t('settings.sheetTheme') },
  { value: 'light', label: t('settings.sheetLight') },
  { value: 'dark', label: t('settings.sheetDark') },
  { value: 'gray', label: t('settings.sheetGray') },
] as const;

interface AppHeaderProps {
  document: LayoutDocument;
  host: HostAdapter;
  reviewOpen: boolean;
  proposalsCount: number;
  saveStatus: 'saved' | 'saving';
  theme: 'light' | 'dark';
  view: 'draw' | 'prompt';
  tool: Tool;
  prefs: EditorPrefs;
  onNameChange: (name: string) => void;
  onReviewOpen: () => void;
  onNew: () => void;
  onOpenExample: () => void;
  onHelpOpen: () => void;
  onToolChange: (tool: Tool) => void;
  onThemeToggle: () => void;
  onSave: () => void;
  onPrefsChange: (prefs: EditorPrefs) => void;
}

function numberInput(
  value: number,
  min: number,
  onChange: (value: number) => void,
  ariaLabel: string,
) {
  return (
    <input
      type="number"
      aria-label={ariaLabel}
      value={value}
      min={min}
      onChange={(event) => {
        const next = Number.parseInt(event.target.value, 10);
        if (Number.isFinite(next)) onChange(Math.max(min, next));
      }}
    />
  );
}

export function AppHeader({
  document,
  host,
  reviewOpen,
  proposalsCount,
  saveStatus,
  theme,
  view,
  tool,
  prefs,
  onNameChange,
  onReviewOpen,
  onNew,
  onOpenExample,
  onHelpOpen,
  onToolChange,
  onThemeToggle,
  onSave,
  onPrefsChange,
}: AppHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const closeMenus = (event: PointerEvent) => {
      const target = event.target as Node;
      headerRef.current
        ?.querySelectorAll<HTMLDetailsElement>('details[open]')
        .forEach((details) => {
          if (!details.contains(target)) details.removeAttribute('open');
        });
    };
    window.document.addEventListener('pointerdown', closeMenus, true);
    return () =>
      window.document.removeEventListener('pointerdown', closeMenus, true);
  }, []);

  const setPref = <K extends keyof EditorPrefs>(
    key: K,
    value: EditorPrefs[K],
  ) => onPrefsChange({ ...prefs, [key]: value });

  return (
    <header ref={headerRef} className="app-header">
      <div className="brand" aria-label="WireFramePrompter">
        <span className="brand-mark">
          <WireFrameLogo />
        </span>
        <span className="brand-name">
          WireFrame<span className="brand-accent">Prompter</span>
        </span>
      </div>
      {!reviewOpen && (
        <div
          className="header-leading"
          role="toolbar"
          aria-label={t('header.fileTools')}
        >
          <details className="project-menu open-menu">
            <summary
              className="icon-button"
              title={t('header.open')}
              aria-label={t('header.open')}
            >
              <FolderOpen size={17} />
            </summary>
            <div className="menu-popover">
              <button
                onClick={(event) => {
                  host.pickProject();
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open');
                }}
              >
                <FolderOpen size={16} />
                {t('header.openLayout')}
              </button>
              <button
                onClick={(event) => {
                  onOpenExample();
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open');
                }}
              >
                <LayoutTemplate size={16} />
                {t('header.template')}
              </button>
            </div>
          </details>
          <button
            className="icon-button"
            title={t('header.newProject')}
            aria-label={t('header.newProject')}
            onClick={onNew}
          >
            <FilePlus2 size={17} />
          </button>
          <span className="header-divider" />
          <HeaderToolSelect
            label={t('header.cursorMode')}
            value={tool === 'pan' ? 'pan' : 'select'}
            active={tool === 'select' || tool === 'pan'}
            options={cursorTools}
            onChange={onToolChange}
          />
          <button
            className={`icon-button ${tool === 'rectangle' ? 'active' : ''}`}
            title={t('header.rectangleShortcut')}
            aria-label={t('tool.rectangle')}
            aria-pressed={tool === 'rectangle'}
            onClick={() => onToolChange('rectangle')}
          >
            <Square size={17} />
          </button>
          <HeaderToolSelect
            label={t('header.elementType')}
            value={tool}
            active={['line', 'text', 'button'].includes(tool)}
            options={drawingTools}
            onChange={onToolChange}
          />
        </div>
      )}
      <div className="header-project">
        <input
          aria-label={t('header.projectName')}
          value={document.name}
          onChange={(event) => onNameChange(event.target.value)}
        />
        <span className={`save-state ${saveStatus}`}>
          {saveStatus === 'saving' && <span className="saving-dot" />}
          {saveStatus === 'saving' ? t('header.saving') : ''}
        </span>
      </div>
      <div className="header-actions">
        {view === 'draw' && proposalsCount > 0 && (
          <button
            className="icon-button proposals-button has-proposals"
            title={t('header.proposalsAria')}
            aria-label={t('header.proposalsAria')}
            onClick={onReviewOpen}
          >
            <RefreshCw size={17} />
            <b>{proposalsCount}</b>
          </button>
        )}
        <details className="settings-menu">
          <summary
            className="icon-button"
            title={t('settings.menu')}
            aria-label={t('settings.menu')}
          >
            <Settings size={17} />
          </summary>
          <div
            className="menu-popover settings-popover"
            role="dialog"
            aria-label={t('settings.menu')}
          >
            <div className="settings-group">
              <span className="settings-label">{t('settings.canvasSize')}</span>
              <div className="settings-size">
                {numberInput(
                  prefs.canvasWidth,
                  1,
                  (value) => setPref('canvasWidth', value),
                  t('settings.width'),
                )}
                <span aria-hidden="true">×</span>
                {numberInput(
                  prefs.canvasHeight,
                  1,
                  (value) => setPref('canvasHeight', value),
                  t('settings.height'),
                )}
              </div>
              <div className="settings-presets">
                {canvasPresets.map(([width, height]) => (
                  <button
                    key={`${width}x${height}`}
                    className={
                      prefs.canvasWidth === width &&
                      prefs.canvasHeight === height
                        ? 'active'
                        : ''
                    }
                    onClick={() =>
                      onPrefsChange({
                        ...prefs,
                        canvasWidth: width,
                        canvasHeight: height,
                      })
                    }
                  >
                    {width}×{height}
                  </button>
                ))}
              </div>
            </div>
            <div className="settings-group">
              <span className="settings-label">{t('settings.gridStep')}</span>
              {numberInput(
                prefs.gridSize,
                1,
                (value) => setPref('gridSize', value),
                t('settings.gridStep'),
              )}
            </div>
            <div className="settings-group">
              <label className="settings-label" htmlFor="sheet-background">
                {t('settings.sheetBackground')}
              </label>
              <select
                id="sheet-background"
                value={prefs.sheetBackground}
                onChange={(event) =>
                  setPref(
                    'sheetBackground',
                    event.target.value as EditorPrefs['sheetBackground'],
                  )
                }
              >
                {sheetOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="settings-check">
              <input
                type="checkbox"
                checked={prefs.colorCoding}
                onChange={(event) =>
                  setPref('colorCoding', event.target.checked)
                }
              />
              <span>
                {t('settings.colorCoding')}
                <small>{t('settings.colorCodingHint')}</small>
              </span>
            </label>
            <label className="settings-check">
              <input
                type="checkbox"
                checked={prefs.autoSelectTool}
                onChange={(event) =>
                  setPref('autoSelectTool', event.target.checked)
                }
              />
              <span>{t('settings.autoSelect')}</span>
            </label>
            <label className="settings-check">
              <input
                type="checkbox"
                checked={prefs.rmbRepeatTool}
                onChange={(event) =>
                  setPref('rmbRepeatTool', event.target.checked)
                }
              />
              <span>
                {t('settings.rmbRepeat')}
                <small>{t('settings.rmbRepeatHint')}</small>
              </span>
            </label>
          </div>
        </details>
        <button
          className="icon-button help-button"
          title={t('header.shortcuts')}
          aria-label={t('header.shortcuts')}
          onClick={onHelpOpen}
        >
          <Keyboard size={17} />
        </button>
        <button
          className="icon-button theme-button"
          title={t('header.theme')}
          aria-label={t('header.theme')}
          onClick={onThemeToggle}
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <button
          className="icon-button save-button"
          aria-label={t('header.save')}
          title={t('header.save')}
          onClick={onSave}
        >
          <Save size={16} />
        </button>
      </div>
    </header>
  );
}

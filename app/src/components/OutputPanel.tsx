import { useMemo, useState } from 'react'
import { Check, Clipboard, Download, FileJson, FileText, RotateCcw, Sparkles } from 'lucide-react'
import { generateLayoutJson, generatePrompt, generateScheme, type LayoutDocument } from '@/core'
import type { HostAdapter } from '@/platform/host'

type OutputTab = 'scheme' | 'json' | 'prompt'

interface OutputPanelProps {
  document: LayoutDocument
  host: HostAdapter
  onNotice: (message: string, tone?: 'info' | 'error') => void
}

export function OutputPanel({ document, host, onNotice }: OutputPanelProps) {
  const [tab, setTab] = useState<OutputTab>('prompt')
  const [drafts, setDrafts] = useState<Partial<Record<OutputTab, string>>>({})
  const [copied, setCopied] = useState<OutputTab | null>(null)
  const generatedScheme = useMemo(() => generateScheme(document), [document])
  const generatedJson = useMemo(() => generateLayoutJson(document), [document])
  const effectiveScheme = drafts.scheme ?? generatedScheme
  const effectiveJson = drafts.json ?? generatedJson
  const generatedPrompt = useMemo(
    () => generatePrompt(document, effectiveScheme, effectiveJson),
    [document, effectiveScheme, effectiveJson],
  )
  const value = tab === 'scheme' ? effectiveScheme : tab === 'json' ? effectiveJson : drafts.prompt ?? generatedPrompt

  const copy = async (target: OutputTab) => {
    const content = target === 'scheme'
      ? effectiveScheme
      : target === 'json'
        ? effectiveJson
        : drafts.prompt ?? generatedPrompt
    const success = await host.copy(content)
    if (success) {
      setCopied(target)
      window.setTimeout(() => setCopied(null), 1600)
      onNotice(target === 'prompt' ? 'Готовый промпт скопирован' : target === 'json' ? 'JSON скопирован' : 'Схема скопирована')
    } else {
      onNotice('Автоматическое копирование недоступно. Выделите текст вручную.', 'error')
    }
  }

  const save = (extension: 'txt' | 'md') => {
    host.saveOutput(value, extension, `${document.name || 'макет'}-${tab}`)
    if (host.mode === 'browser') onNotice(`Файл .${extension} подготовлен`)
  }

  return (
    <section className="output-panel" aria-label="Результат преобразования">
      <div className="output-header">
        <div className="output-tabs" role="tablist" aria-label="Формат результата">
          <button role="tab" aria-selected={tab === 'scheme'} className={tab === 'scheme' ? 'active' : ''} onClick={() => setTab('scheme')}><FileText size={15} />Схема</button>
          <button role="tab" aria-selected={tab === 'json'} className={tab === 'json' ? 'active' : ''} onClick={() => setTab('json')}><FileJson size={15} />JSON</button>
          <button role="tab" aria-selected={tab === 'prompt'} className={tab === 'prompt' ? 'active' : ''} onClick={() => setTab('prompt')}><Sparkles size={15} />Готовый промпт</button>
        </div>
        <div className="output-actions">
          {drafts[tab] !== undefined && (
            <button className="icon-button" title="Сбросить ручные правки" aria-label="Сбросить ручные правки" onClick={() => setDrafts((current) => ({ ...current, [tab]: undefined }))}><RotateCcw size={16} /></button>
          )}
          <button className="button subtle compact" onClick={() => save('txt')}><Download size={15} />.txt</button>
          <button className="button subtle compact md-download" onClick={() => save('md')}><Download size={15} />.md</button>
          <button className="button primary copy-main" onClick={() => copy(tab)}>
            {copied === tab ? <Check size={16} /> : <Clipboard size={16} />}
            {copied === tab ? 'Скопировано' : tab === 'prompt' ? 'Копировать промпт' : 'Копировать'}
          </button>
        </div>
      </div>
      <div className="output-editor-wrap">
        <textarea
          className="output-editor"
          aria-label={tab === 'scheme' ? 'Текстовая схема' : tab === 'json' ? 'JSON макета' : 'Готовый промпт для ИИ'}
          spellCheck={false}
          value={value}
          onChange={(event) => setDrafts((current) => ({ ...current, [tab]: event.target.value }))}
        />
      </div>
      <div className="output-footer">
        <span>{value.length.toLocaleString('ru-RU')} знаков · {document.settings.style === 'unicode' ? 'Unicode' : 'ASCII'} · {document.settings.density}%</span>
        <div>
          <button onClick={() => copy('scheme')}>Схема</button>
          <button onClick={() => copy('json')}>JSON</button>
          <button onClick={() => copy('prompt')}>Промпт</button>
          {host.mode === 'vscode' && <button className="insert-link" onClick={() => host.insertPrompt(drafts.prompt ?? generatedPrompt)}>Вставить в активный редактор</button>}
        </div>
      </div>
    </section>
  )
}

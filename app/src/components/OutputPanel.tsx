interface OutputPanelProps {
  value: string
  onChange: (value: string) => void
}

export function OutputPanel({ value, onChange }: OutputPanelProps) {
  return (
    <section className="prompt-panel" aria-label="Готовый промпт">
      <div className="output-editor-wrap">
        <textarea
          className="output-editor"
          aria-label="Готовый промпт для ИИ"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </section>
  )
}

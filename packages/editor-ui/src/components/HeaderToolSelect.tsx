import { ChevronDown, type LucideIcon } from 'lucide-react';
import { t } from '@/i18n';
import type { Tool } from '@/core';

interface ToolOption {
  value: Tool;
  label: string;
  icon: LucideIcon;
}

interface HeaderToolSelectProps {
  label: string;
  value: Tool;
  active: boolean;
  options: ToolOption[];
  onChange: (tool: Tool) => void;
}

export function HeaderToolSelect({
  label,
  value,
  active,
  options,
  onChange,
}: HeaderToolSelectProps) {
  const current =
    options.find((option) => option.value === value) ?? options[0];
  const CurrentIcon = current.icon;
  return (
    <div className={`header-tool-select ${active ? 'active' : ''}`}>
      <button
        className="icon-button"
        title={current.label}
        aria-label={current.label}
        aria-pressed={active}
        onClick={() => onChange(current.value)}
      >
        <CurrentIcon size={17} />
      </button>
      <details>
        <summary aria-label={t('toolSelect.openList', { label })}>
          <ChevronDown size={12} />
        </summary>
        <div className="menu-popover tool-select-menu">
          {options.map((option) => {
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                className={option.value === current.value ? 'active' : ''}
                aria-pressed={option.value === current.value}
                onClick={(event) => {
                  onChange(option.value);
                  event.currentTarget
                    .closest('details')
                    ?.removeAttribute('open');
                }}
              >
                <Icon size={16} />
                {option.label}
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Lock,
  MessageSquareText,
  Trash2,
  Unlock,
  X,
  type LucideIcon,
} from 'lucide-react';
import { tools } from '@/components/tools';
import { t } from '@/i18n';
import type { LayoutElement, Tool } from '@/core';

export type ContextMenuState =
  | { kind: 'object'; x: number; y: number; element: LayoutElement }
  | { kind: 'tool'; x: number; y: number };

interface CanvasContextMenuProps {
  menu: ContextMenuState;
  tool: Tool;
  onClose: () => void;
  onEditComment: (id: string) => void;
  onLockChange: (id: string, locked: boolean) => void;
  onLayerChange: (
    id: string,
    direction: 'forward' | 'backward' | 'front' | 'back',
  ) => void;
  onDelete: (id: string) => void;
  onToolChange: (tool: Tool) => void;
}

interface MenuButtonProps {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function MenuButton({
  icon: Icon,
  label,
  danger,
  disabled,
  onClick,
}: MenuButtonProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className={danger ? 'danger-item' : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={16} />
      {label}
    </button>
  );
}

export function CanvasContextMenu({
  menu,
  tool,
  onClose,
  onEditComment,
  onLockChange,
  onLayerChange,
  onDelete,
  onToolChange,
}: CanvasContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const handlePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      )
        onClose();
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('pointerdown', handlePointer);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('pointerdown', handlePointer);
    };
  }, [onClose]);

  const width = 230;
  const height = menu.kind === 'object' ? 370 : 330;
  const left = Math.max(8, Math.min(menu.x, window.innerWidth - width - 8));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - height - 8));
  const closeAndRun = (action: () => void) => {
    action();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="canvas-context-menu"
      role="menu"
      aria-label={
        menu.kind === 'object'
          ? t('ctx.objectMenu')
          : t('ctx.toolMenu')
      }
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {menu.kind === 'object' ? (
        <>
          <MenuButton
            icon={MessageSquareText}
            label={t('ctx.addComment')}
            onClick={() =>
              closeAndRun(() => onEditComment(menu.element.id))
            }
          />
          <MenuButton
            icon={ArrowUp}
            label={t('ctx.moveUp')}
            onClick={() =>
              closeAndRun(() => onLayerChange(menu.element.id, 'forward'))
            }
          />
          <MenuButton
            icon={ArrowDown}
            label={t('ctx.moveDown')}
            onClick={() =>
              closeAndRun(() => onLayerChange(menu.element.id, 'backward'))
            }
          />
          <MenuButton
            icon={ChevronsUp}
            label={t('ctx.moveToFront')}
            onClick={() =>
              closeAndRun(() => onLayerChange(menu.element.id, 'front'))
            }
          />
          <MenuButton
            icon={ChevronsDown}
            label={t('ctx.moveToBack')}
            onClick={() =>
              closeAndRun(() => onLayerChange(menu.element.id, 'back'))
            }
          />
          <MenuButton
            icon={menu.element.locked ? Unlock : Lock}
            label={
              menu.element.locked ? t('ctx.unlock') : t('ctx.lock')
            }
            onClick={() =>
              closeAndRun(() =>
                onLockChange(menu.element.id, !menu.element.locked),
              )
            }
          />
          <MenuButton
            icon={Trash2}
            label={t('ctx.delete')}
            danger
            disabled={menu.element.locked}
            onClick={() =>
              closeAndRun(() => onDelete(menu.element.id))
            }
          />
          <MenuButton
            icon={X}
            label={t('ctx.cancel')}
            onClick={onClose}
          />
        </>
      ) : (
        <>
          {tools.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                role="menuitem"
                key={item.id}
                className={item.id === tool ? 'active' : undefined}
                onClick={() => closeAndRun(() => onToolChange(item.id))}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
          <MenuButton icon={X} label={t('ctx.cancel')} onClick={onClose} />
        </>
      )}
    </div>
  );
}

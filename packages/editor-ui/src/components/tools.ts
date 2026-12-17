import {
  Hand,
  MousePointer2,
  RectangleHorizontal,
  Slash,
  Square,
  Type,
} from 'lucide-react';
import { t } from '@/i18n';
import type { Tool } from '@/core';

export const tools: Array<{
  id: Tool;
  label: string;
  shortLabel: string;
  shortcut: string;
  icon: typeof MousePointer2;
}> = [
  {
    id: 'select',
    label: t('tool.select'),
    shortLabel: t('tool.selectShort'),
    shortcut: 'V',
    icon: MousePointer2,
  },
  {
    id: 'text',
    label: t('tool.text'),
    shortLabel: t('tool.text'),
    shortcut: 'T',
    icon: Type,
  },
  {
    id: 'button',
    label: t('tool.button'),
    shortLabel: t('tool.button'),
    shortcut: 'B',
    icon: RectangleHorizontal,
  },
  {
    id: 'rectangle',
    label: t('tool.rectangle'),
    shortLabel: t('tool.rectangle'),
    shortcut: 'R',
    icon: Square,
  },
  {
    id: 'line',
    label: t('tool.line'),
    shortLabel: t('tool.line'),
    shortcut: 'L',
    icon: Slash,
  },
  {
    id: 'pan',
    label: t('tool.pan'),
    shortLabel: t('tool.pan'),
    shortcut: 'H',
    icon: Hand,
  },
];

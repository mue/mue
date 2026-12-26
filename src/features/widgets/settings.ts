import {
  PRIMARY_TYPES,
  WIDGETS,
  type PrimaryType,
  type WidgetType,
} from '@/features/widgets/registry/registry';

export type { PrimaryType, WidgetType } from '@/features/widgets/registry/registry';

export const CONTROL_IDS = ['photo'] as const;

export type ControlId = (typeof CONTROL_IDS)[number];

export const isControl = (id: string | null): id is ControlId => {
  return (CONTROL_IDS as readonly (string | null)[]).includes(id);
};

export type Anchor =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'center'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

export type Column = 'left' | 'center' | 'right';

export type Position = { anchor: Anchor; x: number; y: number };

export type WidgetItem = {
  id: string;
  type: WidgetType;
  position: Position | null;
  column?: string;
  width: number | null;
  height: number | null;
  hidden?: boolean;
  settings: Record<string, unknown> | null;
};

const FIRST_ITEMS: PrimaryType[] = [
  'search',
  'greeting',
  'time',
  'quicklinks',
  'quote',
  'quoteInfo',
  'date',
  'message',
  'weather',
  'notes',
  'todo',
  'countdown',
  'pomodoro',
  'news',
  'maximise',
  'refresh',
  'settingsButton',
];

const primary = (type: PrimaryType): WidgetItem => ({
  id: type,
  type,
  position: WIDGETS[type].place ?? null,
  width: null,
  height: null,
  settings: null,
});

export const widgetSettings = {
  items: [...new Set([...FIRST_ITEMS, ...PRIMARY_TYPES])].map(primary),
  push: true,
  controls: {
    photo: { anchor: 'bottom-left', x: 16, y: 16 },
  } as Record<ControlId, Position>,
};

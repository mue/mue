export type PrimaryType =
  | 'search'
  | 'greeting'
  | 'time'
  | 'quicklinks'
  | 'quote'
  | 'date'
  | 'message'
  | 'weather'
  | 'notes'
  | 'todo'
  | 'countdown'
  | 'pomodoro'
  | 'news'
  | 'refresh'
  | 'maximise'
  | 'settingsButton';

export type WidgetType = PrimaryType | 'embed' | 'group';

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
  settings: Record<string, unknown> | null;
};

const primary = (type: PrimaryType, position: Position | null = null): WidgetItem => {
  return { id: type, type, position, width: null, height: null, settings: null };
};

export const widgetSettings = {
  items: [
    primary('search', { anchor: 'top-left', x: 16, y: 16 }),
    primary('greeting'),
    primary('time'),
    primary('quicklinks'),
    primary('quote'),
    primary('date'),
    primary('message'),
    primary('weather', { anchor: 'bottom-right', x: 16, y: 16 }),
    primary('notes', { anchor: 'top-right', x: 16, y: 80 }),
    primary('todo', { anchor: 'top-left', x: 16, y: 80 }),
    primary('countdown', { anchor: 'left', x: 16, y: 0 }),
    primary('pomodoro', { anchor: 'bottom', x: 0, y: 16 }),
    primary('news', { anchor: 'right', x: 16, y: 0 }),
    primary('maximise', { anchor: 'top-right', x: 118, y: 16 }),
    primary('refresh', { anchor: 'top-right', x: 67, y: 16 }),
    primary('settingsButton', { anchor: 'top-right', x: 16, y: 16 }),
  ],
  push: true,
  controls: {
    photo: { anchor: 'bottom-left', x: 16, y: 16 },
  } as Record<ControlId, Position>,
};

export const groupSettings = {
  description: '',
  descriptionSide: 'top' as 'top' | 'bottom' | 'left' | 'right',
  background: 'glass' as 'glass' | 'colour' | 'none',
  colour: '#1f2937',
  direction: 'column' as 'column' | 'row',
};

export const embedSettings = {
  name: '',
  url: '',
  refusedUrl: '',
  renderAbove: false,
  elementId: '',
};

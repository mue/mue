export type PrimaryType =
  | 'search'
  | 'greeting'
  | 'time'
  | 'quicklinks'
  | 'quote'
  | 'date'
  | 'message'
  | 'weather';

export type WidgetType = PrimaryType | 'embed';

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
  column?: Column;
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
  ],
};

export const embedSettings = {
  name: '',
  url: '',
  renderAbove: false,
  elementId: '',
};

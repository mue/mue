import { countdownWidget } from '@/features/countdown/widget';
import { customWidget } from '@/features/custom/widget';
import { greetingWidget } from '@/features/greeting/widget';
import { maximiseWidget } from '@/features/maximise/widget';
import { messageWidget } from '@/features/message/widget';
import { newsWidget } from '@/features/news/widget';
import { notesWidget } from '@/features/notes/widget';
import { photoArrowsWidget } from '@/features/photo-arrows/widget';
import { pomodoroWidget } from '@/features/pomodoro/widget';
import { quicklinksWidget } from '@/features/quicklinks/widget';
import { quoteInfoWidget, quoteWidget } from '@/features/quote/widget';
import { refreshWidget } from '@/features/refresh/widget';
import { searchWidget } from '@/features/search/widget';
import { settingsButtonWidget } from '@/features/settings-button/widget';
import { dateWidget, timeWidget } from '@/features/time/widget';
import { todoWidget } from '@/features/todo/widget';
import { weatherWidget } from '@/features/weather/widget';
import { embedWidget } from '@/features/widgets/embed/embed-widget';
import { groupWidget } from '@/features/widgets/group/group-widget';
import type { Definition } from '@/features/widgets/registry/define-widget';

const widgets = {
  time: timeWidget,
  date: dateWidget,
  greeting: greetingWidget,
  message: messageWidget,
  quote: quoteWidget,
  quoteInfo: quoteInfoWidget,
  countdown: countdownWidget,
  pomodoro: pomodoroWidget,
  news: newsWidget,
  notes: notesWidget,
  todo: todoWidget,
  quicklinks: quicklinksWidget,
  search: searchWidget,
  weather: weatherWidget,
  refresh: refreshWidget,
  maximise: maximiseWidget,
  photoArrows: photoArrowsWidget,
  settingsButton: settingsButtonWidget,
  custom: customWidget,
  embed: embedWidget,
  group: groupWidget,
};

type Widgets = typeof widgets;

type TypesWith<Shape> = {
  [Type in keyof Widgets]: Widgets[Type] extends Shape ? Type : never;
}[keyof Widgets];

export type WidgetType = keyof Widgets;
export type PrimaryType = TypesWith<{ defaults: { enabled: boolean } }>;
export type ZoomableType = TypesWith<{ defaults: { zoom: number } }>;
export type ButtonType = TypesWith<{ kind: 'button' }>;

export type StyledType = TypesWith<{ defaults: { surface: object } }>;
export type StyledSection = StyledType | 'photoInfo';

export type WidgetSections = { [Type in WidgetType]: Widgets[Type]['defaults'] };

export const WIDGETS: Record<WidgetType, Definition> = widgets;

export const WIDGET_TYPES = Object.keys(widgets) as WidgetType[];

export const isPrimary = (type: WidgetType): type is PrimaryType => {
  return 'enabled' in WIDGETS[type].defaults;
};

export const isButton = (type: WidgetType): type is ButtonType => WIDGETS[type].kind === 'button';
export const isStyled = (type: WidgetType): type is StyledType => {
  return 'surface' in WIDGETS[type].defaults;
};

export const isZoomable = (type: WidgetType): type is ZoomableType => {
  return 'zoom' in WIDGETS[type].defaults;
};

export const PRIMARY_TYPES = WIDGET_TYPES.filter(isPrimary);

export const widgetSections = Object.fromEntries(
  WIDGET_TYPES.map((type) => [type, WIDGETS[type].defaults]),
) as WidgetSections;

import { cn } from 'cn';
import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react';
import { useStore } from 'zustand';

import { appState } from '@/lib/app-state';
import { useSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { setPlacing, uiStore } from '@/lib/ui';

import { Countdown } from '@/features/countdown/countdown';
import { Greeting } from '@/features/greeting/greeting';
import { Maximise } from '@/features/maximise/maximise';
import { useMaximised } from '@/features/maximise/use-maximised';
import { Message } from '@/features/message/message';
import { Notes } from '@/features/notes/notes';
import { Pomodoro } from '@/features/pomodoro/pomodoro';
import { QuickLinks } from '@/features/quicklinks/quicklinks';
import { Quote } from '@/features/quote/quote';
import { Refresh } from '@/features/refresh/refresh';
import { Search } from '@/features/search/search';
import { SettingsButton } from '@/features/settings-button/settings-button';
import { Clock } from '@/features/time/clock';
import { DateWidget } from '@/features/time/date';
import { inColumn, useShownWidgets } from '@/features/widgets/api/items';
import { Embed } from '@/features/widgets/components/embed';
import { PageMenu } from '@/features/widgets/components/page-menu';
import { WidgetFrame } from '@/features/widgets/components/widget-frame';
import { WidgetGroup } from '@/features/widgets/components/widget-group';
import { findSpace } from '@/features/widgets/editor/push';
import { useEditorRoute } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';
import '@/features/news/state';

const Weather = lazy(() => import('@/features/weather/weather'));
const News = lazy(() => import('@/features/news/news'));
const Todo = lazy(() =>
  import('@/features/todo/todo').then((module) => ({ default: module.Todo })),
);
const MoveHandle = lazy(() => import('@/features/widgets/editor/move-handle'));
const Editor = lazy(() => import('@/features/widgets/editor/editor'));

const components: Record<Exclude<WidgetType, 'group'>, ComponentType> = {
  search: Search,
  greeting: Greeting,
  time: Clock,
  quicklinks: QuickLinks,
  quote: Quote,
  date: DateWidget,
  message: Message,
  weather: Weather,
  notes: Notes,
  todo: Todo,
  countdown: Countdown,
  pomodoro: Pomodoro,
  news: News,
  refresh: Refresh,
  maximise: Maximise,
  settingsButton: SettingsButton,
  embed: Embed,
};

const SMALL_SCREEN = 640;
const SETTLE_DELAY = 600;

const SIDES = {
  left: 'left-4 items-start text-left',
  right: 'right-4 items-end text-right',
} as const;

const SIDE_NAMES = ['left', 'right'] as const;

export function Widgets() {
  const shown = useShownWidgets();
  const { open: editing, selected } = useEditorRoute();
  const offline = useSetting('app.offlineMode');
  const showWelcome = useStore(appState, (state) => state.showWelcome);
  const status = useStore(uiStore, (state) => state.welcome);

  const maximised = useMaximised(
    editing,
    shown.some(({ type }) => type === 'maximise'),
  );

  const placing = useStore(uiStore, (state) => state.placing);

  const [fadeIn, setFadeIn] = useState(false);

  useEffect(() => widgetUndo.watch(), []);

  useEffect(() => {
    return uiStore.subscribe(({ welcome }, previous) => {
      if (welcome === previous.welcome) {
        return;
      }

      if (welcome === 'preview') {
        window.onbeforeunload = () => resetStorage();
      }

      if (welcome === 'done') {
        window.onbeforeunload = null;
        setFadeIn(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!placing) {
      return;
    }

    const timer = setTimeout(() => {
      setPlacing(null);

      if (window.innerWidth >= SMALL_SCREEN) {
        findSpace(placing, true);
      }
    }, SETTLE_DELAY);

    return () => clearTimeout(timer);
  }, [placing]);

  const renderWidget = (item: WidgetItem) => {
    if (item.type === 'group') {
      const members = inColumn(shown, item.id);

      return (
        <WidgetFrame key={item.id} item={item} editing={editing}>
          {(members.length > 0 || editing) && (
            <WidgetGroup position={item.position} empty={members.length === 0}>
              {members.map(renderWidget)}
            </WidgetGroup>
          )}
        </WidgetFrame>
      );
    }

    const Component = components[item.type];

    return (
      <WidgetFrame key={item.id} item={item} editing={editing}>
        <Suspense fallback={null}>
          {!(item.type === 'weather' && offline) && <Component />}
        </Suspense>
      </WidgetFrame>
    );
  };

  const sides = SIDE_NAMES.map((side) => ({ side, items: inColumn(shown, side) }));
  const groups = shown.filter(({ type }) => type === 'group');

  const stacked = new Set([
    ...sides.flatMap(({ items }) => items),
    ...groups.flatMap(({ id }) => inColumn(shown, id)),
  ]);

  return (
    <>
      <PageMenu />

      <div
        id="widgets"
        inert={editing}
        className={cn(
          'pointer-events-none',
          maximised && 'invisible **:transition-none!',
          showWelcome && status === null ? 'behind-welcome' : fadeIn && 'fade-in-widgets',
        )}
      >
        {shown.filter((item) => !stacked.has(item)).map(renderWidget)}

        {sides.map(
          ({ side, items }) =>
            items.length > 0 && (
              <div
                key={side}
                data-column={side}
                className={cn(
                  'pointer-events-none absolute inset-y-0 flex max-w-1/3 flex-col [--group-room:33.33vw] justify-center gap-5',
                  SIDES[side],
                )}
              >
                {items.map(renderWidget)}
              </div>
            ),
        )}
      </div>

      <Suspense fallback={null}>
        {editing ? <Editor selected={selected} /> : !maximised && <MoveHandle />}
      </Suspense>
    </>
  );
}

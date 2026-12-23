import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react';
import { useStore } from 'zustand';

import { appState } from '@/lib/app-state';
import { useSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';
import { uiStore } from '@/lib/ui';

import { Greeting } from '@/features/greeting/greeting';
import { Message } from '@/features/message/message';
import { QuickLinks } from '@/features/quicklinks/quicklinks';
import { Quote } from '@/features/quote/quote';
import { Search } from '@/features/search/search';
import { Clock } from '@/features/time/clock';
import { DateWidget } from '@/features/time/date';
import { useShownWidgets } from '@/features/widgets/api/items';
import { Embed } from '@/features/widgets/components/embed';
import { WidgetFrame } from '@/features/widgets/components/widget-frame';
import { useEditorRoute } from '@/features/widgets/editor/route';
import type { WidgetType } from '@/features/widgets/settings';

const Weather = lazy(() => import('@/features/weather/weather'));
const Editor = lazy(() => import('@/features/widgets/editor/editor'));

const components: Record<WidgetType, ComponentType> = {
  search: Search,
  greeting: Greeting,
  time: Clock,
  quicklinks: QuickLinks,
  quote: Quote,
  date: DateWidget,
  message: Message,
  weather: Weather,
  embed: Embed,
};

export function Widgets() {
  const shown = useShownWidgets();
  const { open: editing, selected } = useEditorRoute();
  const offline = useSetting('app.offlineMode');
  const showWelcome = useStore(appState, (state) => state.showWelcome);
  const status = useStore(uiStore, (state) => state.welcome);

  const [fadeIn, setFadeIn] = useState(false);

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

  return (
    <>
      <div
        id="widgets"
        inert={editing}
        className={
          showWelcome && status === null ? 'behind-welcome' : fadeIn ? 'fade-in-widgets' : undefined
        }
      >
        {shown.map((item) => {
          const Component = components[item.type];

          return (
            <WidgetFrame key={item.id} item={item} editing={editing}>
              <Suspense fallback={null}>
                {!(item.type === 'weather' && offline) && <Component />}
              </Suspense>
            </WidgetFrame>
          );
        })}
      </div>

      {editing && (
        <Suspense fallback={null}>
          <Editor selected={selected} />
        </Suspense>
      )}
    </>
  );
}

import { Fragment, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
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
import { CustomWidgets } from '@/features/widgets/custom-widgets';

const Weather = lazy(() => import('@/features/weather/weather'));

export function Widgets() {
  const order = useSetting('app.widgetOrder');
  const showWelcome = useStore(appState, (state) => state.showWelcome);
  const status = useStore(uiStore, (state) => state.welcome);

  const [fadeIn, setFadeIn] = useState(false);

  const enabled = {
    time: useSetting('time.enabled'),
    greeting: useSetting('greeting.enabled'),
    quote: useSetting('quote.enabled'),
    date: useSetting('date.enabled'),
    quicklinks: useSetting('quicklinks.enabled'),
    message: useSetting('message.enabled'),
  };

  const search = useSetting('search.enabled');
  const weatherEnabled = useSetting('weather.enabled');

  const online = !useSetting('app.offlineMode');

  const widgets: Record<string, ReactNode> = {
    time: enabled.time && <Clock />,
    greeting: enabled.greeting && <Greeting />,
    quote: enabled.quote && <Quote />,
    date: enabled.date && <DateWidget />,
    quicklinks: enabled.quicklinks && <QuickLinks />,
    message: enabled.message && <Message />,
  };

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
    <div
      id="widgets"
      className={
        showWelcome && status === null ? 'behind-welcome' : fadeIn ? 'fade-in-widgets' : undefined
      }
    >
      <Suspense fallback={null}>
        {search && <Search />}

        {order.map((id, index) => (
          <Fragment key={index}>{widgets[id]}</Fragment>
        ))}

        {weatherEnabled && online && <Weather />}
        <CustomWidgets centered />
      </Suspense>
    </div>
  );
}

import { Fragment, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import Greeting from '@/features/greeting/greeting';
import Message from '@/features/message/message';
import QuickLinks from '@/features/quicklinks/quicklinks';
import Quote from '@/features/quote/quote';
import Search from '@/features/search/search';
import Clock from '@/features/time/clock';
import DateWidget from '@/features/time/date';
import {
  clearSettings,
  getRawSetting,
  removeRawSetting,
  setRawSetting,
  settingsStore,
  useRawSetting,
  useSetting,
} from '@/lib/settings';
import { CustomWidgets } from '@/features/widgets/custom-widgets';
import { uiStore } from '@/lib/ui';

const Weather = lazy(() => import('@/features/weather/weather'));

const showWelcome = () => settingsStore.getState().raw.showWelcome;

export function Widgets() {
  const order = useSetting('order') as string[];
  const [welcome, setWelcome] = useState(showWelcome);
  const [fadeIn, setFadeIn] = useState(false);
  const enabled = {
    time: useRawSetting('time') === 'true',
    greeting: useRawSetting('greeting') === 'true',
    quote: useRawSetting('quote') === 'true',
    date: useRawSetting('date') === 'true',
    quicklinks: useRawSetting('quicklinksenabled') === 'true',
    message: useRawSetting('message') === 'true',
  };
  const search = useRawSetting('searchBar') === 'true';
  const weatherEnabled = useRawSetting('weatherEnabled') === 'true';
  const online = useRawSetting('offlineMode') === 'false';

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
      if (welcome === previous.welcome) return;
      if (welcome === 'preview') {
        setWelcome(showWelcome());
        setRawSetting('showWelcome', 'true');
        window.onbeforeunload = () => clearSettings();
      } else if (welcome === 'done') {
        setWelcome(showWelcome());
        window.onbeforeunload = null;
        if (getRawSetting('justCompletedWelcome') === 'true') {
          setFadeIn(true);
          setTimeout(() => removeRawSetting('justCompletedWelcome'), 2000);
        }
      }
    });
  }, []);

  return (
    <div
      id="widgets"
      className={welcome !== 'false' ? 'behind-welcome' : fadeIn ? 'fade-in-widgets' : undefined}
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

export default Widgets;

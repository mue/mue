import { Fragment, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import Greeting from 'features/greeting/Greeting';
import Message from 'features/message/Message';
import QuickLinks from 'features/quicklinks/QuickLinks';
import Quote from 'features/quote/Quote';
import Search from 'features/search/Search';
import Clock from 'features/time/Clock';
import DateWidget from 'features/time/Date';
import { settingsStore, useRawSetting, useSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import { CustomWidgets } from '../CustomWidgets';

const Weather = lazy(() => import('features/weather/Weather'));

const showWelcome = () => settingsStore.getState().raw.showWelcome;

export function Widgets() {
  const order = useSetting('order') as string[];
  const [welcome, setWelcome] = useState(showWelcome);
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
    const refresh = (data: string) => {
      if (data === 'widgetsWelcome') {
        setWelcome(showWelcome());
        localStorage.setItem('showWelcome', 'true');
        window.onbeforeunload = () => localStorage.clear();
      } else if (data === 'widgetsWelcomeDone') {
        setWelcome(showWelcome());
        window.onbeforeunload = null;
      }
    };

    EventBus.on('refresh', refresh);
    return () => EventBus.off('refresh', refresh);
  }, []);

  if (welcome !== 'false') return <div id="widgets" />;

  return (
    <div id="widgets">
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

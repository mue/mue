import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { ToastContainer } from 'react-toastify';
import variables from 'config/variables';
import { TranslationProvider } from 'contexts/TranslationContext';
import Background from 'features/background/Background';
import { CustomWidgets } from 'features/misc/CustomWidgets';
import Modals from 'features/misc/modals/Modals';
import { Widgets } from 'features/misc/views/Widgets';
import { getLoadedTranslations } from 'lib/translations';
import EventBus from 'utils/eventbus';
import { installDefaultPacks } from 'utils/marketplace/installDefaultPacks';
import { registerAllHandlers } from 'utils/marketplace/registerHandlers';
import { loadSettings, moveSettings } from 'utils/settings';

const reloadsSettings = ['other', 'greeting', 'clock', 'quote'];

function useAppSetup() {
  useEffect(() => {
    registerAllHandlers();

    if (!localStorage.getItem('firstRun') || !localStorage.getItem('stats')) {
      moveSettings();
      window.location.reload();
    }

    loadSettings();
    installDefaultPacks();

    const refresh = (data: string) => {
      if (reloadsSettings.includes(data)) loadSettings(true);
    };

    EventBus.on('refresh', refresh);
    variables.stats.tabLoad();

    return () => EventBus.off('refresh', refresh);
  }, []);
}

export function App() {
  const [toastDisplayTime] = useState(
    () => parseInt(localStorage.getItem('toastDisplayTime') ?? '', 10) || 2500,
  );
  const [showBackground] = useState(() => localStorage.getItem('background') === 'true');

  useAppSetup();

  return (
    <TranslationProvider
      initialLanguage={variables.languagecode || localStorage.getItem('language') || 'en_GB'}
      initialTranslations={getLoadedTranslations()}
    >
      {showBackground && <Background />}
      <CustomWidgets />
      <ToastContainer
        position="top-center"
        autoClose={toastDisplayTime}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
      />
      <div id="center">
        <Widgets />
        <Modals />
      </div>
      <Outlet />
    </TranslationProvider>
  );
}

export default App;

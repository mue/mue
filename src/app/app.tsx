import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { ToastContainer } from 'react-toastify';
import variables from '@/config/variables';
import { TranslationProvider } from '@/lib/i18n/translation-context';
import Background from '@/features/background/background';
import { CustomWidgets } from '@/features/widgets/custom-widgets';
import Modals from '@/app/modals';
import { Widgets } from '@/features/widgets/widgets';
import { getLoadedTranslations } from '@/lib/i18n/translations';
import { useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { installDefaultPacks } from '@/features/marketplace/api/install-default-packs';
import { loadSettings } from '@/features/settings/api/load';
import { moveSettings } from '@/features/settings/api/move';

const reloadsSettings = ['other', 'greeting', 'clock', 'quote'];

function useAppSetup() {
  useEffect(() => {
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
  const showBackground = useSetting('background');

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

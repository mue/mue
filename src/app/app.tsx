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
import { installDefaultPacks } from '@/features/marketplace/api/install-default-packs';
import { loadSettings } from '@/features/settings/api/load';
import { moveSettings } from '@/features/settings/api/move';
import { settingsStore } from '@/lib/settings';

const DOM_SETTING =
  /^(theme|tabName|animations|textBorder|customcss|font|fontweight|fontstyle|(widget|settings|greeting|clock|quote)(Font|FontWeight|FontStyle|Color))$/;

const domSettingsChanged = (raw: Record<string, string>, previous: Record<string, string>) =>
  Object.keys({ ...raw, ...previous }).some(
    (key) => raw[key] !== previous[key] && DOM_SETTING.test(key),
  );

function useAppSetup() {
  useEffect(() => {
    if (!localStorage.getItem('firstRun') || !localStorage.getItem('stats')) {
      moveSettings();
      window.location.reload();
    }

    loadSettings();
    installDefaultPacks();

    const unsubscribe = settingsStore.subscribe(({ raw }, { raw: previous }) => {
      if (domSettingsChanged(raw, previous)) loadSettings(true);
    });
    variables.stats.tabLoad();

    return unsubscribe;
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

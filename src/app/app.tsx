import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { ToastContainer } from 'react-toastify';
import { tabLoad } from '@/features/stats/api/stats';
import Background from '@/features/background/background';
import { CustomWidgets } from '@/features/widgets/custom-widgets';
import Modals from '@/app/modals';
import { Widgets } from '@/features/widgets/widgets';
import { settingsStore, useSetting } from '@/lib/settings';
import { installDefaultPacks } from '@/features/marketplace/api/install-default-packs';
import { applySettings, loadSettings } from '@/features/settings/api/load';

function useAppSetup() {
  useEffect(() => {
    loadSettings();
    void installDefaultPacks();

    const unsubscribe = settingsStore.subscribe((state, previous) => {
      if (
        state.app !== previous.app ||
        state.greeting.font !== previous.greeting.font ||
        state.greeting.colour !== previous.greeting.colour ||
        state.time.font !== previous.time.font ||
        state.time.colour !== previous.time.colour ||
        state.quote.font !== previous.quote.font ||
        state.quote.colour !== previous.quote.colour
      ) {
        applySettings(state);
      }
    });
    tabLoad();

    return unsubscribe;
  }, []);
}

export function App() {
  const toastDisplayTime = useSetting('app.toastDuration');
  const showBackground = useSetting('background.enabled');

  useAppSetup();

  return (
    <>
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
    </>
  );
}

export default App;

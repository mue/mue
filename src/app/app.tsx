import { useEffect, useLayoutEffect } from 'react';
import { Toaster } from 'sonner';

import { getAppState } from '@/lib/app-state';
import { startFrameNavigation } from '@/lib/frame-navigation';
import { settingsStore, useSetting } from '@/lib/settings';

import { Modals } from '@/app/modals';
import Background from '@/features/background/background';
import { startKeybinds } from '@/features/keybinds/listen';
import { applySettings, loadSettings } from '@/features/settings/api/load';
import { tabLoad } from '@/features/stats/api/stats';
import { Widgets } from '@/features/widgets/widgets';

function useAppSetup() {
  useLayoutEffect(() => loadSettings(), []);

  useEffect(() => startFrameNavigation(), []);

  useEffect(() => startKeybinds(), []);

  useEffect(() => {
    if (getAppState().defaultPacksPending) {
      void import('@/features/marketplace/api/install-default-packs').then((module) => {
        return module.installDefaultPacks();
      });
    }

    const unsubscribe = settingsStore.subscribe((state, previous) => {
      if (
        state.app !== previous.app ||
        state.widgets !== previous.widgets ||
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

      <Toaster
        position="top-center"
        closeButton
        toastOptions={{
          duration: toastDisplayTime,
          unstyled: true,
          classNames: {
            toast: 'glass box-border flex min-h-16 w-full items-center gap-3 px-5 py-4 text-[15px]',
            content: 'min-w-0 flex-1',
            icon: 'flex shrink-0',
            actionButton:
              'shrink-0 cursor-pointer border-0 bg-transparent p-0 text-[15px] font-semibold text-brand [font-family:inherit] hover:opacity-80',
            closeButton:
              'order-last flex shrink-0 cursor-pointer border-0 bg-transparent p-0 text-inherit opacity-60 hover:opacity-100',
          },
        }}
      />

      <div id="center">
        <Widgets />
        <Modals />
      </div>
    </>
  );
}

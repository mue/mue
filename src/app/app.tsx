import { Direction } from 'radix-ui';
import { useEffect, useLayoutEffect } from 'react';

import { getAppState } from '@/lib/app-state';
import { startFrameNavigation } from '@/lib/frame-navigation';
import { useDirection } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';

import { Modals } from '@/app/modals';
import { Toaster } from '@/app/toaster';
import { leaveFirstPaint } from '@/features/background/api/first-paint/first-paint';
import { keepNextTabReady } from '@/features/background/api/first-paint/next-tab';
import Background from '@/features/background/background';
import { startKeybinds } from '@/features/keybinds/listen';
import { startBookmarkSync } from '@/features/quicklinks/api/browser/bookmark-sync';
import { keepNextQuotesReady } from '@/features/quote/api/next-quote';
import { applyLook, followDeviceTheme } from '@/features/settings/api/look/apply-look';
import { greetConsole } from '@/features/settings/api/look/greet-console';
import { widgetStylesChanged } from '@/features/settings/api/look/widget-styles';
import { tabLoad } from '@/features/stats/api/stats';
import { Widgets } from '@/features/widgets/widgets';

function useAppSetup() {
  useLayoutEffect(() => applyLook(), []);

  useEffect(() => greetConsole(), []);

  useEffect(() => startFrameNavigation(), []);

  useEffect(() => followDeviceTheme(), []);

  useEffect(() => startKeybinds(), []);

  useEffect(() => startBookmarkSync(), []);

  useEffect(() => keepNextTabReady(), []);

  useEffect(() => keepNextQuotesReady(), []);

  useEffect(() => {
    const installDefaults = () => {
      if (getAppState().defaultPacksPending) {
        void import('@/features/marketplace/api/install/install-default-packs').then((module) => {
          return module.installDefaultPacks();
        });
      }
    };

    installDefaults();
    window.addEventListener('online', installDefaults);

    const unsubscribe = settingsStore.subscribe((state, previous) => {
      if (
        state.app !== previous.app ||
        state.widgets !== previous.widgets ||
        widgetStylesChanged(state, previous)
      ) {
        applyLook(state);
      }
    });

    tabLoad();

    return () => {
      unsubscribe();
      window.removeEventListener('online', installDefaults);
    };
  }, []);
}

export function App() {
  const direction = useDirection();
  const showBackground = useSetting('background.enabled');

  useAppSetup();

  useLayoutEffect(() => {
    document.body.classList.toggle('no-background', !showBackground);
    leaveFirstPaint();
  }, [showBackground]);

  return (
    <Direction.Provider dir={direction}>
      {showBackground && <Background />}

      <Toaster />

      <div id="center">
        <Widgets />
        <Modals />
      </div>
    </Direction.Provider>
  );
}

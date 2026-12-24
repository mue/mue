import { Direction } from 'radix-ui';
import { useEffect, useLayoutEffect } from 'react';

import { getAppState } from '@/lib/app-state';
import { startFrameNavigation } from '@/lib/frame-navigation';
import { useDirection, useT } from '@/lib/i18n';
import { settingsStore, useSetting } from '@/lib/settings';

import { Modals } from '@/app/modals';
import { Toaster } from '@/app/toaster';
import Background from '@/features/background/background';
import { startKeybinds } from '@/features/keybinds/listen';
import { startBookmarkSync } from '@/features/quicklinks/api/bookmark-sync';
import {
  applySettings,
  followDeviceTheme,
  loadSettings,
  widgetStylesChanged,
} from '@/features/settings/api/load';
import { tabLoad } from '@/features/stats/api/stats';
import { Widgets } from '@/features/widgets/widgets';

function useAppSetup() {
  useLayoutEffect(() => loadSettings(), []);

  useEffect(() => startFrameNavigation(), []);

  useEffect(() => followDeviceTheme(), []);

  useEffect(() => startKeybinds(), []);

  useEffect(() => startBookmarkSync(), []);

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
        widgetStylesChanged(state, previous)
      ) {
        applySettings(state);
      }
    });

    tabLoad();

    return unsubscribe;
  }, []);
}

export function App() {
  const t = useT();
  const direction = useDirection();
  const showBackground = useSetting('background.enabled');

  useAppSetup();

  useLayoutEffect(() => {
    document.body.classList.toggle('no-background', !showBackground);
  }, [showBackground]);

  return (
    <Direction.Provider dir={direction}>
      {showBackground && <Background />}

      <Toaster />

      <main id="center">
        <h1 className="sr-only">{t('app.tab_name')}</h1>
        <Widgets />
        <Modals />
      </main>
    </Direction.Provider>
  );
}

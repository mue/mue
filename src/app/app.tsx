import { useEffect, useLayoutEffect } from 'react';

import { getAppState } from '@/lib/app-state';
import { startFrameNavigation } from '@/lib/frame-navigation';
import { settingsStore, useSetting } from '@/lib/settings';

import { Modals } from '@/app/modals';
import { Toaster } from '@/app/toaster';
import Background from '@/features/background/background';
import { startKeybinds } from '@/features/keybinds/listen';
import { startBookmarkSync } from '@/features/quicklinks/api/bookmark-sync';
import { applySettings, loadSettings } from '@/features/settings/api/load';
import { tabLoad } from '@/features/stats/api/stats';
import { Widgets } from '@/features/widgets/widgets';

function useAppSetup() {
  useLayoutEffect(() => loadSettings(), []);

  useEffect(() => startFrameNavigation(), []);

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
        state.greeting.font !== previous.greeting.font ||
        state.greeting.colour !== previous.greeting.colour ||
        state.time.font !== previous.time.font ||
        state.time.colour !== previous.time.colour ||
        state.quote.font !== previous.quote.font ||
        state.quote.colour !== previous.quote.colour ||
        state.quoteInfo.font !== previous.quoteInfo.font ||
        state.quoteInfo.colour !== previous.quoteInfo.colour
      ) {
        applySettings(state);
      }
    });

    tabLoad();

    return unsubscribe;
  }, []);
}

export function App() {
  const showBackground = useSetting('background.enabled');

  useAppSetup();

  return (
    <>
      {showBackground && <Background />}

      <Toaster />

      <div id="center">
        <Widgets />
        <Modals />
      </div>
    </>
  );
}

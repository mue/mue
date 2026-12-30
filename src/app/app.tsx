import { Direction } from 'radix-ui';
import { Suspense, useEffect, useLayoutEffect } from 'react';
import { useStore } from 'zustand';

import { getAppState } from '@/lib/app-state';
import { startFrameNavigation } from '@/lib/frame-navigation';
import { useDirection } from '@/lib/i18n';
import { lazyPage } from '@/lib/loading/lazy-page';
import { settingsStore, useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { Modals } from '@/app/modals';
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

const TEXT_SHADOW_CLASS = { new: undefined, old: 'textBorder', none: 'no-textBorder' };

const Toaster = lazyPage(() => import('@/app/toaster').then((m) => m.Toaster));

export function App() {
  const direction = useDirection();
  const showBackground = useSetting('background.enabled');
  const textShadow = useSetting('app.textShadow');
  const toaster = useStore(uiStore, (state) => state.toaster);

  useAppSetup();

  useLayoutEffect(() => {
    document.body.classList.toggle('no-background', !showBackground);
    leaveFirstPaint();
  }, [showBackground]);

  return (
    <Direction.Provider dir={direction}>
      {showBackground && <Background />}

      {toaster && (
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      )}

      <div id="center" className={TEXT_SHADOW_CLASS[textShadow]}>
        <Widgets />
        <Modals />
      </div>
    </Direction.Provider>
  );
}

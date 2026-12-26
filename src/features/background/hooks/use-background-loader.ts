import { useCallback, useEffect, useRef } from 'react';

import { useFrequencyInterval } from '@/hooks/use-frequency-interval';
import { settingsStore, useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { followMatch } from '@/features/background/api/match/photo-match';
import {
  isBackgroundDue,
  loadBackground,
  restoreBackground,
  shouldReplaceOnOpen,
} from '@/features/background/api/shown/background-loader';
import { isHidden } from '@/features/background/api/shown/hidden-photos';
import { backgroundState, shownBackground, type BackgroundData } from '@/features/background/state';

type Show = (
  data: BackgroundData | null,
  signal: AbortSignal,
  replace?: boolean,
) => Promise<boolean>;

export function useBackgroundLoader(show: Show) {
  const frequency = useSetting('background.frequency');
  const request = useRef<AbortController>(null);

  const run = useCallback(
    async ({ restore = false, replace = false } = {}) => {
      request.current?.abort();

      const controller = new AbortController();
      const { signal } = controller;

      request.current = controller;

      try {
        const cached = restore && !shouldReplaceOnOpen() ? await restoreBackground() : null;

        if (cached) {
          await show(cached, signal);
        } else {
          await loadBackground((data) => show(data, signal, replace));
        }
      } catch (error) {
        if (!signal.aborted) {
          console.error('Failed to load background:', error);
        }
      }
    },
    [show],
  );

  const load = useCallback(() => void run(), [run]);

  useFrequencyInterval(frequency, isBackgroundDue, load);

  useEffect(() => {
    void run({ restore: true });

    return () => request.current?.abort();
  }, [run]);

  useEffect(() => followMatch(() => void run({ restore: true })), [run]);

  useEffect(() => {
    return uiStore.subscribe(({ backgroundRequest }, previous) => {
      if (backgroundRequest !== previous.backgroundRequest) {
        load();
      }
    });
  }, [load]);

  useEffect(() => {
    return settingsStore.subscribe(({ background }, { background: previous }) => {
      const { current, favourite, waitingPack } = backgroundState.getState();

      if (background === previous || favourite) {
        return;
      }

      if (waitingPack && background.type !== previous.type) {
        if (background.type === 'photo_pack') {
          return;
        }

        backgroundState.setState({ waitingPack: null });

        if (background.type === current?.source) {
          return;
        }
      }

      const info = shownBackground.getState().data?.photoInfo;
      const excluded = info !== undefined && isHidden(info, background.exclude);

      if (background.type !== previous.type) {
        load();
      } else if (background.type === 'colour' && background.colour !== previous.colour) {
        void run({ replace: true });
      } else if (background.exclude !== previous.exclude && excluded) {
        load();
      }
    });
  }, [load, run]);
}

import { getSetting, settingsStore } from '@/lib/settings';

import { dayPartOf } from '@/features/background/api/match/day-part';
import { shownBackground, backgroundState } from '@/features/background/state';
import { shadeOf } from '@/features/settings/api/theme/theme';

const CHOICES = {
  time: { custom: 'dayFolders', photo_pack: 'dayPacks' },
  theme: { custom: 'themeFolders', photo_pack: 'themePacks' },
} as const;

export function matchNow(): { moment: string; choice: string } | null {
  const background = getSetting('background');
  const { match, type } = background;

  if ((match !== 'time' && match !== 'theme') || (type !== 'custom' && type !== 'photo_pack')) {
    return null;
  }

  if (type === 'photo_pack' && getSetting('app.offlineMode')) {
    return null;
  }

  const choices: Record<string, string> = background[CHOICES[match][type]];
  const moment = match === 'time' ? dayPartOf(new Date()) : shadeOf(getSetting('app'));

  return Object.values(choices).some(Boolean) ? { moment, choice: choices[moment]! } : null;
}

export function isMeantForNow(chosenFor: string | undefined, shownAt = 0) {
  const now = matchNow();

  if (!now) {
    return true;
  }

  const byTime = getSetting('background.match') === 'time';

  return now.moment === (chosenFor ?? (byTime ? dayPartOf(new Date(shownAt)) : undefined));
}

export function followMatch(change: () => void) {
  const device = window.matchMedia?.('(prefers-color-scheme: dark)');

  const check = () => {
    const { data } = shownBackground.getState();
    const pinned = backgroundState.getState().favourite !== null;
    const byTheme = getSetting('background.match') === 'theme';

    if (byTheme && data && !pinned && !document.hidden && !isMeantForNow(data.chosenFor)) {
      change();
    }
  };

  const unsubscribe = settingsStore.subscribe(({ app }, { app: previous }) => {
    if (app !== previous) {
      check();
    }
  });

  device?.addEventListener('change', check);
  document.addEventListener('visibilitychange', check);

  return () => {
    unsubscribe();
    device?.removeEventListener('change', check);
    document.removeEventListener('visibilitychange', check);
  };
}

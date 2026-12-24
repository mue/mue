import { t } from '@/lib/i18n';
import { getSetting, updateSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';
import { crossFade } from '@/utils/cross-fade';
import { isRecord } from '@/utils/is-record';

import { isHex } from '@/features/settings/api/contrast';
import type { Palette, Theme } from '@/features/settings/api/theme';

type Colours = { theme: Theme; palette: Palette };

let lastTry: { tried: string; before: Colours } | null = null;

const idOf = ({ theme, palette: { background, text, accent } }: Colours) => {
  return [theme, background, text, accent].join().toLowerCase();
};

const wear = (colours: Colours) => {
  crossFade(() => updateSetting('app', (app) => ({ ...app, ...colours })));
};

const isColour = (value: unknown): value is string => typeof value === 'string' && isHex(value);

export function tryTheme(value: unknown) {
  if (!isRecord(value)) {
    return;
  }

  const { name, background, accent, text } = value;

  if (typeof name !== 'string' || !isColour(background) || !isColour(accent)) {
    return;
  }

  const { theme, palette } = getSetting('app');
  const current = { theme, palette };

  const next: Colours = {
    theme: 'custom',
    palette: { background, accent, text: isColour(text) ? text : '' },
  };

  if (idOf(current) === idOf(next)) {
    return;
  }

  const before = lastTry?.tried === idOf(current) ? lastTry.before : current;

  lastTry = { tried: idOf(next), before };
  wear(next);

  undoToast(t('settings.appearance.theme.gallery.applied', { name }), () => wear(before), 'theme');
}

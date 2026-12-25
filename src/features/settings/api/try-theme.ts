import { crossFade } from '@mue/ui/motion';

import { t } from '@/lib/i18n';
import { getSetting, updateSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';
import { isRecord } from '@/utils/is-record';

import { isHex } from '@/features/settings/api/contrast';
import type { Palette, Theme } from '@/features/settings/api/theme';
import type { Surface } from '@/features/settings/surface';

type Colours = { theme: Theme; palette: Palette; surface: Surface; widgetColour: string };

let lastTry: { tried: string; before: Colours } | null = null;

const idOf = ({ theme, palette, surface, widgetColour }: Colours) => {
  const { background, text, accent } = palette;
  const { colour, borderColour } = surface;

  return [theme, background, text, accent, colour, borderColour, widgetColour].join().toLowerCase();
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

  const { theme, palette, surface, widgetColour, themeWidgets } = getSetting('app');
  const current = { theme, palette, surface, widgetColour };

  const next: Colours = {
    theme: 'custom',
    palette: { background, accent, text: isColour(text) ? text : '' },
    surface: themeWidgets ? { ...surface, colour: '', borderColour: '' } : surface,
    widgetColour: themeWidgets ? '' : widgetColour,
  };

  if (idOf(current) === idOf(next)) {
    return;
  }

  const before = lastTry?.tried === idOf(current) ? lastTry.before : current;

  lastTry = { tried: idOf(next), before };
  wear(next);

  undoToast(t('settings.appearance.theme.gallery.applied', { name }), () => wear(before), 'theme');
}

import { crossFade } from '@mue/ui/motion';

import { t } from '@/lib/i18n';
import { getSetting, setSetting, updateSetting } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';
import { isRecord } from '@/utils/values/is-record';

import { isHex } from '@/features/settings/api/theme/contrast';
import type { GalleryTheme, Palette, Theme } from '@/features/settings/api/theme/theme';
import type { Surface } from '@/features/settings/surface';

type Colours = {
  theme: Theme;
  palette: Palette;
  galleryTheme: GalleryTheme;
  surface: Surface;
  widgetColour: string;
};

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

  const app = getSetting('app');
  const { theme, palette, galleryTheme, surface, widgetColour, themeWidgets } = app;
  const current = { theme, palette, galleryTheme, surface, widgetColour };
  const chosen: Palette = { background, accent, text: isColour(text) ? text : '' };

  const next: Colours = {
    theme: 'custom',
    palette: chosen,
    galleryTheme: { name, ...chosen },
    surface: themeWidgets ? { ...surface, colour: '', borderColour: '' } : surface,
    widgetColour: themeWidgets ? '' : widgetColour,
  };

  if (idOf(current) === idOf(next)) {
    setSetting('app.galleryTheme', next.galleryTheme);

    return;
  }

  const before = lastTry?.tried === idOf(current) ? lastTry.before : current;

  lastTry = { tried: idOf(next), before };
  wear(next);

  undoToast(t('settings.appearance.theme.gallery.applied', { name }), () => wear(before), 'theme');
}

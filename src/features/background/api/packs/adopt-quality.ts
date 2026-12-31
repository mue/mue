import { getSetting, setSetting } from '@/lib/settings';

import { getLibrary, updateLibrary } from '@/features/marketplace/library';

const MUE_PHOTOS = 'd58909e759ec';
const CHOSEN: Record<string, 'datasaver' | 'normal'> = {
  datasaver: 'datasaver',
  low: 'datasaver',
  normal: 'normal',
};

export function adoptPackQuality() {
  const { packSettings } = getLibrary();
  const { quality, ...others } = packSettings[MUE_PHOTOS] ?? {};

  if (!quality) {
    return;
  }

  const chosen = CHOSEN[quality];

  if (chosen && getSetting('background.quality') === 'auto') {
    setSetting('background.quality', chosen);
  }

  updateLibrary({ packSettings: { ...packSettings, [MUE_PHOTOS]: others } });
}

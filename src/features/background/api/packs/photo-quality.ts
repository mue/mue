import { getSetting } from '@/lib/settings';

type Connection = { saveData?: boolean; effectiveType?: string };

const SLOW = ['slow-2g', '2g', '3g'];
const LARGE_SCREEN = 2200;

export function photoQuality() {
  const chosen = getSetting('background.quality');

  if (chosen !== 'auto') {
    return chosen;
  }

  const { connection } = navigator as { connection?: Connection };

  if (connection?.saveData || SLOW.includes(connection?.effectiveType ?? '')) {
    return 'datasaver';
  }

  const longestSide = Math.max(window.screen.width, window.screen.height) * window.devicePixelRatio;

  return longestSide > LARGE_SCREEN ? 'high' : 'normal';
}

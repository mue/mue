import { useSetting } from '@/lib/settings';

export type FilterSettings = { blur: number; brightness: number; filter: string; amount: number };

const NO_EFFECT = { grayscale: 0, sepia: 0, invert: 0, saturate: 100, contrast: 100 };

function colourFilters({ filter, amount }: Pick<FilterSettings, 'filter' | 'amount'>) {
  return Object.entries(NO_EFFECT)
    .map(([name, neutral]) => `${name}(${name === filter ? amount : neutral}%)`)
    .join(' ');
}

export function videoFilter(settings: FilterSettings) {
  return `blur(${settings.blur}px) brightness(${settings.brightness}%) ${colourFilters(settings)}`;
}

export const firstFilter = (settings: Omit<FilterSettings, 'blur'>) => {
  return `brightness(${settings.brightness}%) ${colourFilters(settings)}`;
};

const hasColourFilter = ({ filter, amount }: FilterSettings) => {
  return filter in NO_EFFECT && amount !== NO_EFFECT[filter as keyof typeof NO_EFFECT];
};

const hasBackdrop = (settings: FilterSettings) => settings.blur > 0 || hasColourFilter(settings);

export const hasOverlay = (settings: FilterSettings) => {
  return settings.brightness !== 100 || hasBackdrop(settings);
};

export function overlayStyle(settings: FilterSettings) {
  const backgroundColor = `rgba(0, 0, 0, ${(100 - settings.brightness) / 100})`;

  if (!hasBackdrop(settings)) {
    return { backgroundColor };
  }

  const backdrop = `blur(${settings.blur}px) ${colourFilters(settings)}`;

  return { backdropFilter: backdrop, WebkitBackdropFilter: backdrop, backgroundColor };
}

export const useFilters = (): FilterSettings => ({
  blur: useSetting('background.blur'),
  brightness: useSetting('background.brightness'),
  filter: useSetting('background.filter'),
  amount: useSetting('background.filterAmount'),
});

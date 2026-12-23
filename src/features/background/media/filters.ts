export type FilterSettings = { blur: number; brightness: number; filter: string; amount: number };

function extraFilter({ filter, amount }: FilterSettings) {
  return filter && filter !== 'none' ? ` ${filter}(${amount}%)` : '';
}

export function videoFilter(settings: FilterSettings) {
  return `blur(${settings.blur}px) brightness(${settings.brightness}%)${extraFilter(settings)}`;
}

export function overlayStyle(settings: FilterSettings) {
  const backdrop = `blur(${settings.blur}px)${extraFilter(settings)}`;

  return {
    backdropFilter: backdrop,
    WebkitBackdropFilter: backdrop,
    backgroundColor: `rgba(0, 0, 0, ${(100 - settings.brightness) / 100})`,
  };
}

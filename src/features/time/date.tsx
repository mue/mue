import { useZonedNow } from '@/hooks/use-zoned-now';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';

import { dateText, weekNumber, weekText } from '@/features/time/format';

export function DateWidget({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const enabled = useSetting('date.enabled');
  const zoom = useZoom('date.zoom');
  const showWeek = useSetting('date.weekNumber');
  const weekStart = useSetting('date.weekStart');

  const settings = {
    dateType: useSetting('date.type'),
    pattern: useSetting('date.pattern'),
    datezero: useSetting('date.zeroPadded'),
    dateFormat: useSetting('date.format'),
    shortFormat: useSetting('date.shortSeparator'),
    datenth: useSetting('date.ordinal'),
    dayofweek: useSetting('date.dayOfWeek'),
  };

  const now = useZonedNow(60_000);

  if (!enabled && !preview) {
    return null;
  }

  return (
    <span
      data-part="text"
      className="date page-fade cursor-[initial] font-bold capitalize select-none"
      style={{ fontSize: `${zoom / 100}em`, ['--shadow-shift' as string]: '0.125rem' }}
    >
      {dateText(now, settings, language)}
      <br />
      {showWeek && weekText(t('date.widget.week'), weekNumber(now, weekStart))}
    </span>
  );
}

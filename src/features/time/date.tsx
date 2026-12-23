import { useLanguage, useT } from '@/lib/i18n';
import { useAlignedNow } from '@/hooks/use-aligned-now';
import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';
import { dateText, isoWeek, weekText } from '@/features/time/format';

export function DateWidget({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const enabled = useSetting('date.enabled');
  const timezone = useSetting('app.timezone');
  const zoom = useSetting('date.zoom');
  const weekNumber = useSetting('date.weekNumber');
  const settings = {
    dateType: useSetting('date.type'),
    datezero: useSetting('date.zeroPadded'),
    dateFormat: useSetting('date.shortFormat'),
    shortFormat: useSetting('date.shortSeparator'),
    datenth: useSetting('date.ordinal'),
    dayofweek: useSetting('date.dayOfWeek'),
    longFormat: useSetting('date.longFormat'),
  };
  const local = useAlignedNow(60_000);
  const now = timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;

  if (!enabled && !preview) return null;

  return (
    <span
      className="date cursor-[initial] font-bold capitalize select-none"
      style={{ fontSize: `${zoom / 100}em`, ['--shadow-shift' as string]: '0.125rem' }}
    >
      {dateText(now, settings, language)}
      <br />
      {weekNumber && weekText(t('date.widget.week'), isoWeek(now))}
    </span>
  );
}

export default DateWidget;

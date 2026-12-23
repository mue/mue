import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { useAlignedNow } from '@/hooks/use-aligned-now';
import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';
import { dateText, isoWeek, weekText } from '@/features/time/format';

export function DateWidget({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const enabled = useSetting('date');
  const timezone = useSetting('timezone');
  const zoom = useSetting('zoomDate');
  const weekNumber = useSetting('weeknumber');
  const settings = {
    dateType: useSetting('dateType'),
    datezero: useSetting('datezero'),
    dateFormat: useSetting('dateFormat'),
    shortFormat: useSetting('shortFormat'),
    datenth: useSetting('datenth'),
    dayofweek: useSetting('dayofweek'),
    longFormat: useSetting('longFormat'),
  };
  const local = useAlignedNow(60_000);
  const now = timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;

  if (!enabled && !preview) return null;

  return (
    <span
      className="date cursor-[initial] font-bold capitalize select-none"
      style={{ fontSize: `${zoom / 100}em`, ['--shadow-shift' as string]: '0.125rem' }}
    >
      {dateText(now, settings, variables.languagecode)}
      <br />
      {weekNumber && weekText(t('widgets.date.week'), isoWeek(now))}
    </span>
  );
}

export default DateWidget;

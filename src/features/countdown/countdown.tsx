import { SteadyDigits } from '@/components/ui/steady-digits';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useZonedNow } from '@/hooks/use-zoned-now';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';
import { formatNumber } from '@/utils/format/format-number';
import { unitLabel, unitText } from '@/utils/format/units';

import { remaining } from '@/features/countdown/remaining';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';

export function Countdown({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const locale = useNumberLocale();
  const zoom = useZoom('countdown.zoom');
  const date = useSetting('countdown.date');
  const time = useSetting('countdown.time');
  const yearly = useSetting('countdown.yearly');
  const style = useSetting('countdown.style');
  const after = useSetting('countdown.after');
  const seconds = useSetting('countdown.seconds') && style === 'card';

  const fallback = date ? t('countdown.settings.title') : t('countdown.widget.new_year');
  const name = useSetting('countdown.name') || fallback;

  const now = useZonedNow(seconds ? 1000 : 60_000);
  const left = remaining(now, { date, time, yearly });
  const { phase, target, calendarDays, days, hours, minutes } = left;

  if (phase === 'after' && after === 'hide' && !preview) {
    return null;
  }

  if (style === 'plain') {
    const amount =
      calendarDays > 0
        ? unitText(calendarDays, 'day', language)
        : [
            hours && unitText(hours, 'hour', language, 'narrow'),
            unitText(minutes, 'minute', language, 'narrow'),
          ]
            .filter(Boolean)
            .join(' ');

    return (
      <div
        className="countdown page-fade flex cursor-default flex-col items-center leading-[1.2] font-bold select-none"
        style={{ fontSize: `${zoom / 100}em` }}
      >
        <span data-part="amount" className="text-[2.2em]">
          {phase === 'today' ? t('countdown.widget.today') : amount}
        </span>

        <span data-part="text" className="text-[0.75em] font-medium">
          {phase === 'today'
            ? name
            : t(`countdown.widget.${phase === 'before' ? 'until' : 'since'}`, { name })}
        </span>
      </div>
    );
  }

  const boxes =
    phase === 'after'
      ? ([[calendarDays, 'day']] as const)
      : ([
          [days, 'day'],
          [hours, 'hour'],
          [minutes, 'minute'],
          ...(seconds ? ([[left.seconds, 'second']] as const) : []),
        ] as const);

  const when = target.toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(target.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });

  return (
    <WidgetCard
      type="countdown"
      fallback={fallback}
      zoom={zoom}
      subtitle={when}
      className="countdown"
    >
      {phase === 'today' ? (
        <p className="m-0 px-4 pt-2 pb-5 text-center text-[24px] font-semibold select-none">
          {t('countdown.widget.today')}
        </p>
      ) : (
        <dl className="m-0 flex cursor-default gap-2 px-4 pt-1 pb-4 select-none">
          {boxes.map(([value, unit]) => (
            <div
              key={unit}
              className="flex min-w-0 flex-1 flex-col-reverse items-center rounded-(--radius-control) bg-glass-foreground/8 px-1 py-2.5"
            >
              <dt className="max-w-full truncate text-[12px] text-glass-muted">
                {phase === 'after'
                  ? t('countdown.widget.ago', { unit: unitLabel(value, unit, language) })
                  : unitLabel(value, unit, language)}
              </dt>

              <dd data-part="amount" className="m-0 text-[24px] leading-tight font-semibold">
                <SteadyDigits text={formatNumber(value, locale)} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </WidgetCard>
  );
}

import { useAlignedNow } from '@/hooks/use-zoned-now';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { dayName } from '@/utils/format/units';

import { cityName, cityTime, differenceText } from '@/features/time/cities';
import { SteadyDigits } from '@/features/time/components/steady-digits';
import { clockParts, clockText, type ClockSettings } from '@/features/time/format';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';

type Props = { settings: ClockSettings; zoom: number };

export function WorldClock({ settings, zoom }: Props) {
  const t = useT();
  const language = useLanguage();
  const home = useSetting('app.timezone');
  const cities = useSetting('time.cities');
  const layout = useSetting('time.worldLayout');
  const now = useAlignedNow(settings.seconds ? 1000 : 60_000);

  const rows = cities.map((city) => {
    const { time, dayOffset, difference } = cityTime(now, city.zone, home);
    const parts = clockParts(time, settings);
    const amount = differenceText(difference, language);

    const gap =
      difference === 0
        ? t('time.widget.same_time')
        : t(`time.widget.${difference > 0 ? 'ahead' : 'behind'}`, { amount });

    return {
      id: city.id,
      name: cityName(city),
      text: clockText(parts),
      ampm: parts.ampm,
      detail: `${dayName(dayOffset, language)}, ${gap}`,
    };
  });

  if (layout === 'row') {
    return (
      <ul
        className="world-clock page-fade m-0 flex max-w-[80vw] cursor-default list-none flex-wrap justify-center gap-x-[1.1em] gap-y-[0.5em] p-0 select-none"
        style={{ fontSize: `${zoom / 100}em` }}
      >
        {rows.map(({ id, name, text, ampm }) => (
          <li key={id} className="flex flex-col items-center leading-[1.2]">
            <span className="clock text-[1.5em] font-bold">
              {settings.seconds ? <SteadyDigits text={text} /> : text}
              <span className="ampm ms-[0.15em] text-[0.5em]">{ampm}</span>
            </span>

            <span className="text-[0.65em] font-medium">{name}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <WidgetCard
      type="time"
      fallback={t('time.settings.world.title')}
      zoom={zoom}
      className="world-clock"
    >
      <ul className="m-0 cursor-default list-none p-0 px-4 pb-3 select-none">
        {rows.map(({ id, name, text, ampm, detail }) => (
          <li key={id} className="flex items-center gap-3 py-1.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium">{name}</span>
              <span data-part="difference" className="block truncate text-[13px] text-glass-muted">
                {detail}
              </span>
            </span>

            <span className="clock shrink-0 text-[24px] leading-tight font-semibold">
              {settings.seconds ? <SteadyDigits text={text} /> : text}
              <span className="ampm ms-1 text-[13px] font-medium">{ampm}</span>
            </span>
          </li>
        ))}

        {rows.length === 0 && (
          <li className="py-3 text-center text-[14px] text-glass-muted">
            {t('time.settings.world.empty')}
          </li>
        )}
      </ul>
    </WidgetCard>
  );
}

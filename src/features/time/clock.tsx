import { Suspense, lazy } from 'react';

import { useNumberLocale } from '@/hooks/use-number-locale';
import { useZonedNow } from '@/hooks/use-zoned-now';
import { useSetting } from '@/lib/settings';

import { clockParts, clockText, dayPercentage } from '@/features/time/format';

const AnalogClock = lazy(() => import('@/features/time/components/analog-clock'));

export function Clock({ preview = false }: { preview?: boolean }) {
  const enabled = useSetting('time.enabled');
  const type = useSetting('time.type');
  const zoom = useSetting('time.zoom');
  const locale = useNumberLocale();

  const settings = {
    timeformat: useSetting('time.format'),
    zero: useSetting('time.zeroPadded'),
    seconds: useSetting('time.seconds'),
    locale,
  };

  const colours = {
    hour: useSetting('time.verticalColours.hour'),
    minute: useSetting('time.verticalColours.minute'),
    second: useSetting('time.verticalColours.second'),
  };

  const timezone = useSetting('time.timezone');
  const now = useZonedNow(settings.seconds || type === 'analogue' ? 1000 : 60_000, timezone);

  if (!enabled && !preview) {
    return null;
  }

  if (type === 'analogue') {
    return (
      <Suspense fallback={null}>
        <AnalogClock now={now} />
      </Suspense>
    );
  }

  const parts = clockParts(now, settings);

  if (type === 'verticalClock') {
    return (
      <span
        className="vertical-clock clock-container leading-none select-none"
        style={{ fontSize: `${4 * (zoom / 100)}em` }}
      >
        <div className="hour" style={{ color: colours.hour }}>
          {parts.hour}
        </div>

        <div className="minute" style={{ color: colours.minute }}>
          {parts.minute}
        </div>

        <div
          className="seconds leading-0"
          style={{
            color: colours.second,
            fontSize: `${7 * (zoom / 100)}rem`,
            margin: `${50 * (zoom / 100)}px`,
          }}
        >
          {parts.second}
        </div>
      </span>
    );
  }

  const percentage = type === 'percentageComplete';

  return (
    <span
      className="clock clock-container m-0 cursor-[initial] font-bold select-none animate-in fade-in duration-1000"
      style={{ fontSize: `${4 * (zoom / 100)}em`, ['--shadow-shift' as string]: '0.4rem' }}
    >
      {percentage ? dayPercentage(now, locale) : clockText(parts)}
      <span className="ampm text-[0.5em]">{percentage ? '' : parts.ampm}</span>
    </span>
  );
}

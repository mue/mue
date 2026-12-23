import { Suspense, lazy } from 'react';
import { useAlignedNow } from '@/hooks/use-aligned-now';
import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';
import { clockParts, clockText, dayPercentage } from '@/features/time/format';

const AnalogClock = lazy(() => import('@/features/time/components/analog-clock'));

export function Clock({ preview = false }: { preview?: boolean }) {
  const enabled = useSetting('time.enabled');
  const type = useSetting('time.type');
  const timezone = useSetting('app.timezone');
  const zoom = useSetting('time.zoom');
  const settings = {
    timeformat: useSetting('time.format'),
    zero: useSetting('time.zeroPadded'),
    seconds: useSetting('time.seconds'),
  };
  const colours = {
    hour: useSetting('time.verticalColours.hour'),
    minute: useSetting('time.verticalColours.minute'),
    second: useSetting('time.verticalColours.second'),
  };
  const local = useAlignedNow(settings.seconds || type === 'analogue' ? 1000 : 60_000);
  const now = timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;

  if (!enabled && !preview) return null;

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
      <span className="vertical-clock clock-container text-[4em] leading-none select-none">
        <div className="hour" style={{ color: colours.hour }}>
          {parts.hour}
        </div>
        <div className="minute" style={{ color: colours.minute }}>
          {parts.minute}
        </div>
        <div className="seconds m-[50px] text-[7rem] leading-0" style={{ color: colours.second }}>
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
      {percentage ? dayPercentage(now) : clockText(parts)}
      <span className="ampm text-[0.5em]">{percentage ? '' : parts.ampm}</span>
    </span>
  );
}

export default Clock;

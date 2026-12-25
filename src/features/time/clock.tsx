import { useNumberLocale } from '@/hooks/use-number-locale';
import { useZonedNow } from '@/hooks/use-zoned-now';
import { useSetting, useZoom } from '@/lib/settings';

import { AnalogClock } from '@/features/time/components/analog-clock';
import { SteadyDigits } from '@/features/time/components/steady-digits';
import { clockParts, clockText, dayPercentage } from '@/features/time/format';
import { WorldClock } from '@/features/time/world-clock';

function ClockFace({ preview }: { preview: boolean }) {
  const enabled = useSetting('time.enabled');
  const type = useSetting('time.type');
  const zoom = useZoom('time.zoom');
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

  if (type === 'world') {
    return <WorldClock settings={settings} zoom={zoom} />;
  }

  if (type === 'analogue') {
    return <AnalogClock now={now} />;
  }

  const parts = clockParts(now, settings);

  if (type === 'verticalClock') {
    return (
      <span
        data-part="clock"
        className="vertical-clock clock-container leading-none select-none"
        style={{ fontSize: `${4 * (zoom / 100)}em` }}
      >
        <div className="hour" style={{ color: colours.hour }}>
          {parts.hour}
        </div>

        <div className="minute" style={{ color: colours.minute }}>
          {parts.minute}
        </div>

        {settings.seconds && (
          <div className="seconds" style={{ color: colours.second }}>
            <SteadyDigits text={parts.second} />
          </div>
        )}
      </span>
    );
  }

  const percentage = type === 'percentageComplete';
  const text = percentage ? dayPercentage(now, locale) : clockText(parts);
  const ticking = settings.seconds && !percentage;

  return (
    <span
      data-part="clock"
      className="clock clock-container m-0 cursor-[initial] font-bold select-none animate-in fade-in [animation-duration:1s]"
      style={{ fontSize: `${4 * (zoom / 100)}em`, ['--shadow-shift' as string]: '0.4rem' }}
    >
      {ticking ? <SteadyDigits text={text} /> : text}
      <span data-part="period" className="ampm text-[0.5em]">
        {percentage ? '' : parts.ampm}
      </span>
    </span>
  );
}

export function Clock({ preview = false }: { preview?: boolean }) {
  const name = useSetting('time.name');
  const zoom = useZoom('time.zoom');
  const named = useSetting('time.type') !== 'world' && name !== '';

  if (!named) {
    return <ClockFace preview={preview} />;
  }

  return (
    <div className="flex flex-col items-center">
      <ClockFace preview={preview} />

      <span
        data-part="name"
        className="clock-name cursor-default leading-[1.3] font-medium select-none"
        style={{ fontSize: `${0.8 * (zoom / 100)}em` }}
      >
        {name}
      </span>
    </div>
  );
}

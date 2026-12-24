import { cn } from 'cn';

import { useNumberLocale } from '@/hooks/use-number-locale';
import { useSetting, useZoom } from '@/lib/settings';

import { clockParts, clockText } from '@/features/time/format';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const HANDS = {
  classic: { hour: { length: 25, width: 3.6 }, minute: { length: 38, width: 2.6 } },
  thin: { hour: { length: 25, width: 1.8 }, minute: { length: 39, width: 1.2 } },
  bold: { hour: { length: 24, width: 6 }, minute: { length: 35, width: 4.4 } },
};

const at = (turn: number, distance: number) => {
  const angle = turn * 2 * Math.PI;

  return { x: 50 + Math.sin(angle) * distance, y: 50 - Math.cos(angle) * distance };
};

type HandProps = { turn: number; length: number; width: number; tail?: number; className?: string };

function Hand({ turn, length, width, tail = 0, className }: HandProps) {
  return (
    <line
      x1={50}
      y1={50 + tail}
      x2={50}
      y2={50 - length}
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      transform={`rotate(${turn * 360} 50 50)`}
      className={className}
    />
  );
}

export function AnalogClock({ now }: { now: Date }) {
  const locale = useNumberLocale();
  const timeformat = useSetting('time.format');
  const zoom = useZoom('time.zoom');
  const round = useSetting('time.round');
  const marks = useSetting('time.marks');
  const numbers = useSetting('time.numbers');
  const hands = useSetting('time.hands');
  const secondHand = useSetting('time.secondHand');

  const { hour, minute } = HANDS[hands];

  const parts = clockParts(now, { timeformat, zero: false, seconds: false, locale });
  const label = `${clockText(parts)} ${parts.ampm}`.trim();

  const seconds = now.getSeconds() / 60;
  const minutes = (now.getMinutes() + seconds) / 60;
  const hours = ((now.getHours() % 12) + minutes) / 12;

  const ticks = Array.from({ length: 60 }, (_, index) => index).filter((index) => {
    return marks === 'all' || (marks !== 'none' && index % 5 === 0);
  });

  return (
    <div
      role="img"
      aria-label={label}
      data-part="face"
      className={cn(
        'analogclock clock-container glass animate-in p-3 text-glass-foreground fade-in select-none [animation-duration:1s]',
        round && 'rounded-full!',
      )}
    >
      <svg viewBox="0 0 100 100" aria-hidden className="block" style={{ width: 1.6 * zoom }}>
        {ticks.map((index) => {
          const main = index % 5 === 0;
          const outer = at(index / 60, 47);
          const inner = at(index / 60, main ? 43 : 45.5);

          return (
            <line
              key={index}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="currentColor"
              strokeWidth={main ? 1.6 : 0.7}
              strokeLinecap="round"
              opacity={main ? 0.7 : 0.35}
            />
          );
        })}

        {numbers !== 'none' &&
          ROMAN.map((roman, index) => (
            <text
              key={roman}
              {...at((index + 1) / 12, marks === 'none' ? 41 : 35.5)}
              fill="currentColor"
              fontSize={numbers === 'roman' ? 7 : 8.5}
              fontWeight={600}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {numbers === 'roman' ? roman : index + 1}
            </text>
          ))}

        <Hand turn={hours} {...hour} />
        <Hand turn={minutes} {...minute} />

        {secondHand && (
          <Hand turn={seconds} length={41} width={1.1} tail={8} className="text-brand" />
        )}

        <circle
          cx={50}
          cy={50}
          r={3}
          fill="currentColor"
          className={secondHand ? 'text-brand' : undefined}
        />
      </svg>
    </div>
  );
}

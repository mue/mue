import { cn } from 'cn';
import Clock from 'react-clock';

import { useSetting } from '@/lib/settings';

import 'react-clock/dist/Clock.css';

import '@/features/time/components/analog-clock.css';

export default function AnalogClock({ now }: { now: Date }) {
  const zoom = useSetting('time.zoom');
  const round = useSetting('time.analogue.round');
  const hourHand = useSetting('time.analogue.hourHand');

  return (
    <div className={cn('glass p-4', round && 'rounded-full!')}>
      <Clock
        className={cn(
          'analogclock clock-container mx-auto cursor-[initial] select-none',
          !hourHand && 'no-hour-hand',
        )}
        value={now}
        size={1.5 * zoom}
        renderMinuteMarks={useSetting('time.analogue.minuteMarks')}
        renderHourMarks={useSetting('time.analogue.hourMarks')}
        renderSecondHand={useSetting('time.analogue.secondHand')}
        renderMinuteHand={useSetting('time.analogue.minuteHand')}
      />
    </div>
  );
}

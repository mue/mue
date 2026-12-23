import Clock from 'react-clock';
import { cn } from 'cn';
import { useSetting } from '@/lib/settings';
import 'react-clock/dist/Clock.css';
import '@/features/time/components/analog-clock.css';

export default function AnalogClock({ now }: { now: Date }) {
  const zoom = useSetting('zoomClock');
  const round = useSetting('roundClock');
  const hourHand = useSetting('hourHand');

  return (
    <div className={cn('glass p-4', round && 'rounded-full!')}>
      <Clock
        className={cn(
          'analogclock clock-container mx-auto cursor-[initial] select-none',
          !hourHand && 'no-hour-hand',
        )}
        value={now}
        size={1.5 * zoom}
        renderMinuteMarks={useSetting('minuteMarks')}
        renderHourMarks={useSetting('hourMarks')}
        renderSecondHand={useSetting('secondHand')}
        renderMinuteHand={useSetting('minuteHand')}
      />
    </div>
  );
}

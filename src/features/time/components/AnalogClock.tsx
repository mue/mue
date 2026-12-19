import Clock from 'react-clock';
import { cn } from 'cn';
import { useSetting } from 'lib/settings';
import 'react-clock/dist/Clock.css';
import './analogClock.css';

export default function AnalogClock({ now }: { now: Date }) {
  const zoom = useSetting('zoomClock');
  const round = useSetting('roundClock');

  return (
    <div className={cn('glass p-4', round && 'rounded-full!')}>
      <Clock
        className="analogclock clock-container mx-auto cursor-[initial] select-none"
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

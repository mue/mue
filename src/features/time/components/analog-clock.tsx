import { cn } from 'cn';
import Clock from 'react-clock';

import { useSetting } from '@/lib/settings';

import 'react-clock/dist/Clock.css';

import '@/features/time/components/analog-clock.css';

export default function AnalogClock({ now }: { now: Date }) {
  const zoom = useSetting('time.zoom');
  const round = useSetting('time.round');
  const marks = useSetting('time.marks');

  return (
    <div className={cn('glass p-4', round && 'rounded-full!')}>
      <Clock
        className="analogclock clock-container mx-auto cursor-[initial] select-none"
        value={now}
        size={1.5 * zoom}
        renderMinuteMarks={marks === 'all'}
        renderHourMarks={marks !== 'none'}
        renderSecondHand={useSetting('time.secondHand')}
      />
    </div>
  );
}

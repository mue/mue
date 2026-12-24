import { cn } from 'cn';
import Clock from 'react-clock';

import { useSetting } from '@/lib/settings';

import 'react-clock/dist/Clock.css';

import '@/features/time/components/analog-clock.css';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const HANDS = {
  classic: {},
  thin: { hourHandWidth: 2, minuteHandWidth: 1, hourHandLength: 45, minuteHandLength: 75 },
  bold: { hourHandWidth: 8, minuteHandWidth: 6, hourHandLength: 45, minuteHandLength: 65 },
};

export default function AnalogClock({ now }: { now: Date }) {
  const zoom = useSetting('time.zoom');
  const round = useSetting('time.round');
  const marks = useSetting('time.marks');
  const numbers = useSetting('time.numbers');
  const hands = useSetting('time.hands');

  return (
    <div
      data-part="face"
      className={cn('glass p-4', round && 'rounded-full!')}
      style={{ fontSize: 0.13 * zoom }}
    >
      <Clock
        className="analogclock clock-container mx-auto cursor-[initial] select-none"
        value={now}
        size={1.5 * zoom}
        renderMinuteMarks={marks === 'all'}
        renderHourMarks={marks !== 'none'}
        renderNumbers={numbers !== 'none'}
        formatHour={(_, hour) => (numbers === 'roman' ? ROMAN[hour - 1]! : String(hour))}
        {...HANDS[hands]}
        renderSecondHand={useSetting('time.secondHand')}
      />
    </div>
  );
}

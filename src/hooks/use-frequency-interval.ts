import { useEffect, useState } from 'react';
import {
  FREQUENCY_INTERVALS,
  shouldUpdateByFrequency,
  type Frequency,
  type FrequencyType,
} from '@/lib/frequency-manager';
import { getRawSetting } from '@/lib/settings';

const read = (type: FrequencyType) => (getRawSetting(`${type}Frequency`) || 'refresh') as Frequency;

export function useFrequencyInterval(type: FrequencyType, update: () => void) {
  const [frequency, setFrequency] = useState(() => read(type));

  useEffect(() => {
    const changed = (event: Event) => {
      if ((event as CustomEvent<{ type?: string }>).detail?.type === type) setFrequency(read(type));
    };
    window.addEventListener('frequencyChanged', changed);
    return () => window.removeEventListener('frequencyChanged', changed);
  }, [type]);

  useEffect(() => {
    const interval = FREQUENCY_INTERVALS[frequency];
    if (!interval) return;

    let timer: ReturnType<typeof setInterval> | undefined;

    const updateIfDue = () => {
      if (shouldUpdateByFrequency(type)) update();
    };
    const start = () => {
      timer = setInterval(updateIfDue, interval);
    };
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const visibilityChanged = () => {
      if (document.hidden) {
        stop();
      } else {
        updateIfDue();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', visibilityChanged);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, [type, update, frequency]);
}

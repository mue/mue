import { useEffect } from 'react';

import { FREQUENCY_INTERVALS, type Frequency } from '@/lib/frequency-manager';

export function useFrequencyInterval(frequency: Frequency, due: () => boolean, update: () => void) {
  useEffect(() => {
    const interval = FREQUENCY_INTERVALS[frequency];

    if (!interval) {
      return;
    }

    let timer: ReturnType<typeof setInterval> | undefined;

    const updateIfDue = () => {
      if (due()) {
        update();
      }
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

    if (!document.hidden) {
      start();
    }

    document.addEventListener('visibilitychange', visibilityChanged);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, [frequency, due, update]);
}

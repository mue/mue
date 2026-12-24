import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';

export function useAlignedNow(unit: number, { whileHidden = false } = {}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const runs = () => whileHidden || !document.hidden;

    const schedule = () => {
      timer = setTimeout(
        () => {
          setNow(new Date());
          schedule();
        },
        unit - (Date.now() % unit),
      );
    };

    const visibilityChanged = () => {
      clearTimeout(timer);

      if (runs()) {
        flushSync(() => setNow(new Date()));
        schedule();
      }
    };

    if (runs()) {
      schedule();
    }

    document.addEventListener('visibilitychange', visibilityChanged);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, [unit, whileHidden]);

  return now;
}

export function useZonedNow(unit: number, override = 'auto') {
  const fallback = useSetting('app.timezone');
  const timezone = override === 'auto' ? fallback : override;
  const local = useAlignedNow(unit);

  return timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;
}

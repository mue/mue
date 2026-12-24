import { useEffect, useState } from 'react';

import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';

export function useAlignedNow(unit: number) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const schedule = () => {
      timer = setTimeout(
        () => {
          setNow(new Date());
          schedule();
        },
        unit - (Date.now() % unit),
      );
    };

    schedule();
    return () => clearTimeout(timer);
  }, [unit]);

  return now;
}

export function useZonedNow(unit: number, override = 'auto') {
  const fallback = useSetting('app.timezone');
  const timezone = override === 'auto' ? fallback : override;
  const local = useAlignedNow(unit);

  return timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;
}

import { useEffect, useState } from 'react';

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

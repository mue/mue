import { useEffect, useState } from 'react';

const READY_TIMEOUT = 3000;

export function useFrameLoading() {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!loaded) {
      return;
    }

    const timer = setTimeout(() => setLoading(false), READY_TIMEOUT);

    return () => clearTimeout(timer);
  }, [loaded]);

  const start = () => {
    setLoaded(false);
    setLoading(true);
  };

  return { loading, start, loaded: () => setLoaded(true), ready: () => setLoading(false) };
}

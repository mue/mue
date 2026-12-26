import { whenIdle } from '@/utils/page/when-idle';

type Subscribe = (changed: () => void) => () => void;

export function keepReady(changes: Subscribe[], getReady: () => Promise<void>, wait: number) {
  let settling: ReturnType<typeof setTimeout> | undefined;

  const run = () => {
    getReady().catch((error) => console.error('Could not get the next tab ready:', error));
  };

  const schedule = () => {
    clearTimeout(settling);

    if (!document.hidden) {
      settling = setTimeout(() => whenIdle(run), wait);
    }
  };

  const stops = changes.map((subscribe) => subscribe(schedule));

  schedule();

  return () => {
    clearTimeout(settling);
    stops.forEach((stop) => stop());
  };
}

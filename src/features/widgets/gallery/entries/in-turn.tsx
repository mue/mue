import { useEffect, useState, type ReactNode } from 'react';

import { whenIdle } from '@/utils/page/when-idle';

const waiting = new Set<() => void>();

let busy = false;

function callNext() {
  const [next] = waiting;

  if (busy || !next) {
    return;
  }

  busy = true;

  whenIdle(() => {
    busy = false;

    if (waiting.delete(next)) {
      next();
    }

    callNext();
  });
}

type Props = { placeholder: ReactNode; children: ReactNode };

export function InTurn({ placeholder, children }: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const show = () => setReady(true);

    waiting.add(show);
    callNext();

    return () => {
      waiting.delete(show);
    };
  }, []);

  return ready ? children : placeholder;
}

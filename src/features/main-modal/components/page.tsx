import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { prefersLessMotion } from '@/utils/page/less-motion';

type Props = { path?: string | null; className?: string; children: ReactNode };

export function Page({ path, className, children }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const previous = useRef<string | null>(null);

  const current = path ?? '';

  useLayoutEffect(() => {
    const page = element.current;
    const last = previous.current;

    previous.current = current;

    if (!page || last === current) {
      return;
    }

    page.parentElement?.scrollTo(0, 0);

    if (prefersLessMotion()) {
      return;
    }

    page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  }, [current]);

  return (
    <div ref={element} className={className}>
      {children}
    </div>
  );
}

import { useLayoutEffect, useRef, type ReactNode } from 'react';

type Props = { path?: string | null; className?: string; children: ReactNode };

const depthOf = (path: string) => path.split('/').filter(Boolean).length;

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

    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.body.classList.contains('no-animations');

    if (still) {
      return;
    }

    const direction = last === null ? 0 : Math.sign(depthOf(current) - depthOf(last));
    const side = document.documentElement.dir === 'rtl' ? -1 : 1;

    page.animate(
      [{ opacity: 0, transform: `translateX(${direction * side * 16}px)` }, { opacity: 1 }],
      { duration: 300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }, [current]);

  return (
    <div ref={element} className={className}>
      {children}
    </div>
  );
}

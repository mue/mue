import type { LazyPage } from '@/lib/lazy-page';
import { whenIdle } from '@/utils/when-idle';

export function preloadPages(pages: Pick<LazyPage<never>, 'preload'>[]) {
  const [page, ...rest] = pages;

  if (!page) {
    return;
  }

  whenIdle(() => {
    page
      .preload()
      .catch(() => {})
      .finally(() => preloadPages(rest));
  });
}

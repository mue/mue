import type { LazyPage } from '@/lib/loading/lazy-page';
import { whenIdle } from '@/utils/page/when-idle';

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

import { lazyPage } from '@/lib/loading/lazy-page';

const load = () => import('@/features/main-modal/main-modal');

export const MainModal = lazyPage(() => load().then((module) => module.default));

export function preloadSettings() {
  MainModal.preload()
    .then(load)
    .then(({ preloadFirstPage }) => preloadFirstPage())
    .catch(() => {});
}

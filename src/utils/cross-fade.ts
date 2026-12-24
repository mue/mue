import { prefersLessMotion } from '@/utils/less-motion';

export function crossFade(change: () => void) {
  if (!document.startViewTransition || prefersLessMotion()) {
    change();
    return;
  }

  const { classList } = document.documentElement;

  const { ready } = document.startViewTransition(() => {
    classList.add('blending');
    change();
  });

  const settle = () => classList.remove('blending');

  ready.then(settle, settle);
}

export const prefersLessMotion = () => {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.body.classList.contains('no-animations')
  );
};

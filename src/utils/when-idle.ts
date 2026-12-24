export function whenIdle(callback: () => void) {
  const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1));

  idle(callback);
}

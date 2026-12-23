const KEY = 'mue:reloaded';
const RETRY_AFTER = 30_000;

let reloading = false;

export const isReloading = () => reloading;

export function reloadWhenOutdated() {
  window.addEventListener('vite:preloadError', () => {
    const last = Number(sessionStorage.getItem(KEY));

    if (reloading || !navigator.onLine || Date.now() - last < RETRY_AFTER) {
      return;
    }

    reloading = true;
    sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
  });
}

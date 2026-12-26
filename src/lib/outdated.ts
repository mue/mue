import { uiStore } from '@/lib/ui';

const KEY = 'mue:reloaded';
const DIALOGS_KEY = 'mue:dialogs';
const RETRY_AFTER = 30_000;
const LEAVING_FOR = 5_000;

let reloading = false;

export const isReloading = () => reloading;

function keepDialogs() {
  const { setupDialog, waitingDialogs } = uiStore.getState();

  if (!setupDialog) {
    return;
  }

  try {
    sessionStorage.setItem(DIALOGS_KEY, JSON.stringify({ setupDialog, waitingDialogs }));
  } catch (error) {
    console.error('Failed to keep the open dialog:', error);
  }
}

export function reopenDialogs() {
  const kept = sessionStorage.getItem(DIALOGS_KEY);

  if (kept) {
    sessionStorage.removeItem(DIALOGS_KEY);
    uiStore.setState({ ...JSON.parse(kept), setupsUsed: true });
  }
}

export function reloadWhenOutdated() {
  let leftAt = -Infinity;

  const leave = () => {
    leftAt = Date.now();
  };

  window.addEventListener('beforeunload', leave);

  window.navigation?.addEventListener('navigate', ({ destination, downloadRequest }) => {
    if (!destination.sameDocument && downloadRequest === null) {
      leave();
    }
  });

  window.addEventListener('vite:preloadError', () => {
    const last = Number(sessionStorage.getItem(KEY));
    const leaving = Date.now() - leftAt < LEAVING_FOR;

    if (reloading || leaving || !navigator.onLine || Date.now() - last < RETRY_AFTER) {
      return;
    }

    reloading = true;
    sessionStorage.setItem(KEY, String(Date.now()));
    keepDialogs();
    window.location.reload();
  });
}

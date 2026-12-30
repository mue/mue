import type { toast as Sonner } from 'sonner';

import { uiStore } from '@/lib/ui';

type Toast = typeof Sonner;

let ready: Toast | null = null;
const waiting: ((loaded: Toast) => void)[] = [];

export function toasterReady(loaded: Toast) {
  ready = loaded;
  waiting.splice(0).forEach((send) => send(loaded));
}

function whenReady(send: (loaded: Toast) => void) {
  if (ready) {
    send(ready);
    return;
  }

  waiting.push(send);
  uiStore.setState({ toaster: true });
}

function show(...args: Parameters<Toast>) {
  whenReady((loaded) => loaded(...args));
}

export const toast = Object.assign(show, {
  info: (...args: Parameters<Toast['info']>) => {
    whenReady((loaded) => loaded.info(...args));
  },

  dismiss: (id: string) => {
    if (ready || waiting.length > 0) {
      whenReady((loaded) => loaded.dismiss(id));
    }
  },

  getToasts: () => (ready ? ready.getToasts() : waiting),
});

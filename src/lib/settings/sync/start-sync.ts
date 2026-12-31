import { browser } from 'wxt/browser';

import { settingsStore, type Settings } from '@/lib/settings';
import { joining } from '@/lib/settings/sync/join';
import { pull } from '@/lib/settings/sync/pull';
import { createPush, RETRY_DELAY, type Area } from '@/lib/settings/sync/push';
import { isDocumentItem } from '@/lib/settings/sync/remote';
import { forgetAgreed, syncState } from '@/lib/settings/sync/state';
import { isOn, PREFIX } from '@/lib/settings/sync/synced-keys';
import { isExtension } from '@/lib/storage/backend';
import { catchUp, flushStorage, isFromOutside } from '@/lib/storage/persisted';

const PUSH_DELAY = 2000;
const RECEIVE_DELAY = 50;
const START_LIMIT = 500;

function createSync(area: Area) {
  const push = createPush(area, schedule);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let due = Infinity;
  let last: Promise<unknown> = Promise.resolve();

  async function step(onPulled?: () => void) {
    try {
      const items = await area.get(null);

      await catchUp([settingsStore, syncState]);

      if (isOn()) {
        const join = joining(items);

        if (join !== 'asking') {
          pull(items, join);
          onPulled?.();
          await push(items);
        }

        await flushStorage();
      }
    } catch (error) {
      console.error('Failed to sync settings', error);
      schedule(RETRY_DELAY);
    } finally {
      onPulled?.();
    }
  }

  function run(onPulled?: () => void) {
    const alone = () => {
      return navigator.locks
        ? navigator.locks.request('mue-sync', () => step(onPulled))
        : step(onPulled);
    };

    last = last.then(alone, alone);
    return last;
  }

  function cancel() {
    clearTimeout(timer);
    timer = undefined;
    due = Infinity;
  }

  function schedule(delay: number) {
    const at = Date.now() + delay;

    if (at >= due) {
      return;
    }

    cancel();
    due = at;

    timer = setTimeout(() => {
      cancel();
      void run();
    }, delay);
  }

  function onLocalChange(next: Settings, previous: Settings) {
    if (next.app.sync && !previous.app.sync) {
      if (!isFromOutside()) {
        syncState.setState({ join: 'new', since: 0 });
      }

      void run();
    } else if (next.app.sync) {
      schedule(PUSH_DELAY);
    } else if (previous.app.sync) {
      cancel();
      forgetAgreed();
    }
  }

  function onRemoteChange(keys: string[]) {
    if (isOn() && keys.some((key) => key.startsWith(PREFIX) || isDocumentItem(key))) {
      schedule(RECEIVE_DELAY);
    }
  }

  return { run, schedule, onLocalChange, onRemoteChange };
}

export async function startSync() {
  if (!isExtension || !browser.storage.sync) {
    return;
  }

  const sync = createSync(browser.storage.sync);

  if (isOn()) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, START_LIMIT);
      void sync.run(resolve);
    });
  }

  settingsStore.subscribe((state, previous) => sync.onLocalChange(state, previous));

  syncState.subscribe(({ join }, previous) => {
    if (join !== previous.join && (join === 'local' || join === 'remote')) {
      void sync.run();
    }
  });

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      sync.onRemoteChange(Object.keys(changes));
    }
  });

  window.addEventListener('online', () => {
    if (isOn()) {
      sync.schedule(0);
    }
  });
}

import { browser } from 'wxt/browser';

import { isDocumentItem } from '@/lib/settings/sync/remote';
import { PREFIX } from '@/lib/settings/sync/synced-keys';
import { isExtension } from '@/lib/storage/backend';

export const canSync = isExtension && Boolean(browser?.storage?.sync);

export async function hasRemoteSettings() {
  if (!canSync) {
    return false;
  }

  try {
    const items = await browser.storage.sync.get(null);

    return Object.keys(items).some((key) => key.startsWith(PREFIX) || isDocumentItem(key));
  } catch {
    return false;
  }
}

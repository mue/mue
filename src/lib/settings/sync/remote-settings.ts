import { browser } from 'wxt/browser';

import { isExtension } from '@/lib/storage/backend';

export const canSync = isExtension && Boolean(browser?.storage?.sync);

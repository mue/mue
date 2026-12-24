import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';

import { previewPath, type SiteMessage } from '@/features/setups/api/open-from-site';

export default defineBackground(() => {
  browser.runtime.setUninstallURL('https://muetab.com/uninstall');

  browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
      browser.tabs.create({ url: browser.runtime.getURL('/newtab.html') });
    }
  });

  browser.runtime.onMessageExternal?.addListener((message: SiteMessage, sender, reply) => {
    const path = previewPath(message, sender.origin);

    if (path) {
      void browser.tabs.create({ url: browser.runtime.getURL(path) });
    }

    reply({ ok: path !== null });
  });
});

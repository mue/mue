export default defineBackground(() => {
  browser.runtime.setUninstallURL('https://muetab.com/uninstall');

  browser.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
      browser.tabs.create({ url: browser.runtime.getURL('/newtab.html') });
    }
  });
});

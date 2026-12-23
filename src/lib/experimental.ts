import { getSetting } from '@/lib/settings';

const QUOTE_KEY = 222;

export default function ExperimentalInit() {
  if (!getSetting('experimental.debug')) {
    return;
  }

  document.onkeydown = (event) => {
    if (!event.ctrlKey || event.keyCode !== QUOTE_KEY) {
      return;
    }

    const timeout = getSetting('experimental.debugTimeout');

    if (timeout) {
      setTimeout(() => {
        // oxlint-disable-next-line no-debugger
        debugger;
      }, timeout);
    } else {
      // oxlint-disable-next-line no-debugger
      debugger;
    }
  };
}

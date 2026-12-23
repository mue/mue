import { getRawSetting } from '@/lib/settings';
const QUOTE_KEY = 222;

export default function ExperimentalInit() {
  if (getRawSetting('debug') !== 'true') return;

  document.onkeydown = (event) => {
    if (!event.ctrlKey || event.keyCode !== QUOTE_KEY) return;

    const timeout = Number(getRawSetting('debugtimeout'));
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

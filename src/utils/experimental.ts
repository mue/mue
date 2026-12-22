const QUOTE_KEY = 222;

export default function ExperimentalInit() {
  if (localStorage.getItem('debug') !== 'true') return;

  document.onkeydown = (event) => {
    if (!event.ctrlKey || event.keyCode !== QUOTE_KEY) return;

    const timeout = Number(localStorage.getItem('debugtimeout'));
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

import variables from '@/config/variables';
import ExperimentalInit from '@/lib/experimental';
import { getRawSetting, removeRawSetting, setRawSetting } from '@/lib/settings';

const FONT_WEIGHTS =
  'ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800';
const FALLBACK = "'Lexend Deca', sans-serif";
const CUSTOM_STYLES = [
  'customcss',
  'customwidgetfont',
  'customsettingsfont',
  'customgreetingfont',
  'customclockfont',
  'customquotefont',
];
const SHADOWED = ['greeting', 'clock', 'quote', 'quoteauthor', 'date'];
const RENAMED_FONT_KEYS = [
  ['font', 'widgetFont'],
  ['fontweight', 'widgetFontWeight'],
  ['fontstyle', 'widgetFontStyle'],
] as const;

const setting = (key: string) => getRawSetting(key);

function loadGoogleFont(family: string, id: string) {
  document.getElementById(id)?.remove();
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:${FONT_WEIGHTS}&display=swap`;
  link.id = id;
  document.head.appendChild(link);
}

function injectStyle(id: string, css: string) {
  document.getElementById(id)?.remove();
  document.head.insertAdjacentHTML('beforeend', `<style id="${id}">${css}</style>`);
}

function applyTheme() {
  const { classList } = document.body;
  const theme = setting('theme');
  const dark =
    theme === 'dark' ||
    (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  if (dark) {
    classList.add('dark');
    if (theme === 'dark') classList.remove('light');
  } else {
    classList.remove('dark');
    classList.add('light');
  }
}

function applyGlobalFont(prefix: 'widget' | 'settings', selectors: string) {
  const family = setting(`${prefix}Font`);
  if (!family) return;

  loadGoogleFont(family, `custom${prefix}font-link`);
  injectStyle(
    `custom${prefix}font`,
    `${selectors} {
      font-family: '${family}', ${FALLBACK} !important;
      font-weight: ${setting(`${prefix}FontWeight`) || '400'};
      font-style: ${setting(`${prefix}FontStyle`) || 'normal'};
    }`,
  );
}

function applyWidgetFont(prefix: 'greeting' | 'clock' | 'quote', selectors: string) {
  const family = setting(`${prefix}Font`);
  const weight = setting(`${prefix}FontWeight`);
  const style = setting(`${prefix}FontStyle`);
  const color = setting(`${prefix}Color`);
  if (!family && !weight && !style && !color) return;

  if (family) loadGoogleFont(family, `custom${prefix}font-link`);

  const rules = [
    family && `font-family: '${family}', ${FALLBACK} !important;`,
    weight && `font-weight: ${weight} !important;`,
    style && `font-style: ${style} !important;`,
    color && `color: ${color} !important;`,
  ].filter(Boolean);

  injectStyle(`custom${prefix}font`, `${selectors} {${rules.join('')}}`);
}

export function loadSettings(hotreload = false) {
  for (const [old, current] of RENAMED_FONT_KEYS) {
    const value = setting(old);
    if (value && !setting(current)) {
      setRawSetting(current, value);
      removeRawSetting(old);
    }
  }

  applyTheme();
  document.title = setting('tabName') || variables.getMessage('tabname');

  if (hotreload) {
    for (const id of CUSTOM_STYLES) document.getElementById(id)?.remove();
  }

  document.body.classList.toggle('no-animations', setting('animations') === 'false');

  const textBorder = setting('textBorder');
  for (const name of SHADOWED) {
    document.querySelector(`.${name}`)?.classList.toggle('textBorder', textBorder === 'true');
  }
  document.getElementById('center')?.classList.toggle('no-textBorder', textBorder === 'none');

  const css = setting('customcss');
  if (css) document.head.insertAdjacentHTML('beforeend', `<style id="customcss">${css}</style>`);

  applyGlobalFont(
    'widget',
    '.greeting, .clock, .quote, .quoteauthor, .date, .weather, .navbar, #center',
  );
  applyGlobalFont('settings', '.modal-content, .settings, .preferences, .marketplace, .welcome');
  applyWidgetFont('greeting', '.greeting');
  applyWidgetFont('clock', '.clock, .date');
  applyWidgetFont('quote', '.quote, .quoteauthor');

  if (setting('applinks') === null) setRawSetting('applinks', JSON.stringify([]));
  if (setting('appsEnabled') === null) {
    setRawSetting('showWelcome', 'false');
    setRawSetting('appsEnabled', 'false');
  }

  if (hotreload) return;

  if (setting('experimental') === 'true') ExperimentalInit();

  console.log(`
  █████████████████████████████████████████████████████████████
  ██                                                         ██
  ██               ███    ███ ██    ██ ███████               ██
  ██               ████  ████ ██    ██ ██                    ██
  ██               ██ ████ ██ ██    ██ █████                 ██
  ██               ██  ██  ██ ██    ██ ██                    ██
  ██               ██      ██  ██████  ███████               ██
  ██                                                         ██
  ██                                                         ██
  ██           Copyright 2018-${new Date().getFullYear()} The Mue Authors           ██
  ██           GitHub: https://github.com/mue/mue            ██
  ██                                                         ██
  ██               Thank you for using Mue!                  ██
  ██              Feedback: hello@muetab.com                 ██
  █████████████████████████████████████████████████████████████
  `);
}

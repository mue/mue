import ExperimentalInit from '@/lib/experimental';
import { t } from '@/lib/i18n';
import { settingsStore, type Settings } from '@/lib/settings';

import { unsetFont, type Font } from '@/features/settings/app-settings';

const FONT_WEIGHTS =
  'ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800';

const FALLBACK = "'Lexend Deca', sans-serif";
const SHADOWED = ['greeting', 'clock', 'quote', 'quoteauthor', 'date'];

function loadGoogleFont(family: string, id: string) {
  const href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:${FONT_WEIGHTS}&display=swap`;
  const existing = document.getElementById(id) as HTMLLinkElement | null;

  if (existing?.href === href) {
    return;
  }

  existing?.remove();

  const link = document.createElement('link');

  link.rel = 'stylesheet';
  link.href = href;
  link.id = id;
  document.head.appendChild(link);
}

function setStyle(id: string, css: string) {
  let style = document.getElementById(id);

  if (!css) {
    style?.remove();
    document.getElementById(`${id}-link`)?.remove();
    return;
  }

  if (!style) {
    style = document.createElement('style');
    style.id = id;
    document.head.appendChild(style);
  }

  style.textContent = css;
}

function applyTheme(theme: Settings['app']['theme']) {
  const { classList } = document.body;
  const dark =
    theme === 'dark' ||
    (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  classList.toggle('dark', dark);
  classList.toggle('light', !dark);
}

function applyGlobalFont(id: string, font: Font, selectors: string) {
  if (!font.family) {
    return setStyle(id, '');
  }

  loadGoogleFont(font.family, `${id}-link`);

  setStyle(
    id,
    `${selectors} { font-family: '${font.family}', ${FALLBACK} !important; font-weight: ${font.weight}; font-style: ${font.style}; }`,
  );
}

function applyWidgetFont(id: string, font: Font, colour: string, selectors: string) {
  if (font.family) {
    loadGoogleFont(font.family, `${id}-link`);
  }

  const rules = [
    font.family && `font-family: '${font.family}', ${FALLBACK} !important;`,
    font.weight !== unsetFont.weight && `font-weight: ${font.weight} !important;`,
    font.style !== unsetFont.style && `font-style: ${font.style} !important;`,
    colour && `color: ${colour} !important;`,
  ].filter(Boolean);

  setStyle(id, rules.length ? `${selectors} {${rules.join('')}}` : '');
}

export function applySettings({ app, greeting, time, quote }: Settings = settingsStore.getState()) {
  applyTheme(app.theme);
  document.title = app.tabName || t('app.tab_name');
  document.body.classList.toggle('no-animations', !app.animations);

  for (const name of SHADOWED) {
    document.querySelector(`.${name}`)?.classList.toggle('textBorder', app.textShadow === 'old');
  }

  document.getElementById('center')?.classList.toggle('no-textBorder', app.textShadow === 'none');

  setStyle('customcss', app.customCss);

  applyGlobalFont(
    'customwidgetfont',
    app.widgetFont,
    '.greeting, .clock, .quote, .quoteauthor, .date, .weather, .navbar, #center',
  );

  applyGlobalFont(
    'customsettingsfont',
    app.settingsFont,
    '.modal-content, .settings, .preferences, .marketplace, .welcome',
  );

  applyWidgetFont('customgreetingfont', greeting.font, greeting.colour, '.greeting');
  applyWidgetFont('customclockfont', time.font, time.colour, '.clock, .date');
  applyWidgetFont('customquotefont', quote.font, quote.colour, '.quote, .quoteauthor');
}

export function loadSettings() {
  applySettings();

  if (settingsStore.getState().experimental.enabled) {
    ExperimentalInit();
  }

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

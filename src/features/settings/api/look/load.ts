import { cleanStyles } from '@mue/widget-kit/setup';

import { t } from '@/lib/i18n';
import { readScoped, settingsStore, type Settings } from '@/lib/settings';
import { isExtension } from '@/lib/storage/backend';

import { applyTabIcon } from '@/features/settings/api/tab-icon/tab-icon';
import { shadeOf, themeStyles } from '@/features/settings/api/theme/theme';
import { unsetFont, type Font } from '@/features/settings/app-settings';
import { isStyled, WIDGET_TYPES, type StyledType } from '@/features/widgets/registry/registry';

const FONT_WEIGHTS =
  'ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800';

const FALLBACK = "'Lexend Deca', sans-serif";

export function loadGoogleFont(family: string, id: string) {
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

const AFTER: Record<string, string> = { 'theme-colours': 'customcss' };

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
    document.head.insertBefore(style, document.getElementById(AFTER[id] ?? ''));
  }

  style.textContent = css;
}

export function followDeviceTheme() {
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const follow = () => applyTheme(settingsStore.getState().app);

  device.addEventListener('change', follow);
  return () => device.removeEventListener('change', follow);
}

export function applyTheme(app: Settings['app']) {
  const { classList } = document.body;
  const dark = shadeOf(app) === 'dark';

  classList.toggle('dark', dark);
  classList.toggle('light', !dark);
  setStyle('theme-colours', themeStyles(app));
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

function widgetFontRule(font: Font, colour: string, selectors: string) {
  if (font.family) {
    loadGoogleFont(font.family, `widgetfont-${font.family}`);
  }

  const rules = [
    font.family && `font-family: '${font.family}', ${FALLBACK} !important;`,
    font.weight !== unsetFont.weight && `font-weight: ${font.weight} !important;`,
    font.style !== unsetFont.style && `font-style: ${font.style} !important;`,
    colour && `color: ${colour} !important;`,
  ].filter(Boolean);

  return rules.length ? `${selectors} {${rules.join('')}}` : '';
}

const DEMO_TITLE = document.title;

const FONT_TARGETS = {
  greeting: ['.greeting'],
  time: ['.clock', '.analogclock *'],
  quote: ['.quote'],
  quoteInfo: ['.quoteauthor', '.author-content .title', '.author-content .subtitle'],
  date: ['.date'],
  message: ['.message', '.message *'],
} as const;

const targetsOf = (type: StyledType, id: string) => {
  const inside = type in FONT_TARGETS ? FONT_TARGETS[type as keyof typeof FONT_TARGETS] : null;

  return inside
    ? inside.map((target) => `[data-widget='${id}'] ${target}`)
    : [`[data-widget='${id}'] *`, `[data-widget-popup='${id}'] *`];
};

export const widgetStylesChanged = (state: Settings, previous: Settings) => {
  return [...WIDGET_TYPES.filter(isStyled), 'photoInfo' as const].some((type) => {
    return (['font', 'colour', 'css'] as const).some((key) => {
      return state[type][key] !== previous[type][key];
    });
  });
};

function widgetFontRules(state: Settings) {
  return state.widgets.items.flatMap(({ id, type }) => {
    if (!isStyled(type)) {
      return [];
    }

    const targets = targetsOf(type, id);
    const hasOwnColour = type in FONT_TARGETS;

    return widgetFontRule(
      readScoped(state, `${type}.font`, id) as Font,
      hasOwnColour ? (readScoped(state, `${type}.colour`, id) as string) : '',
      [...targets, ...(id === 'time' ? ['.date'] : [])].join(', '),
    );
  });
}

const PHOTO = '[data-control="photo"]';

function widgetCss(state: Settings) {
  const photo = state.photoInfo.css.trim();

  const widgets = state.widgets.items.flatMap(({ id, type }) => {
    const css = isStyled(type) && (readScoped(state, `${type}.css`, id) as string).trim();

    return css ? [`[data-widget='${id}'], [data-widget-popup='${id}'] {\n${css}\n}`] : [];
  });

  return photo ? [...widgets, `${PHOTO} {\n${photo}\n}`] : widgets;
}

export function applySettings(state: Settings = settingsStore.getState()) {
  const { app } = state;

  applyTheme(app);
  document.title = app.tabName || (isExtension ? t('app.tab_name') : DEMO_TITLE);
  applyTabIcon(app.tabIconStyle, app.tabIcon);
  document.body.classList.toggle('no-animations', !app.animations);

  const center = document.getElementById('center');

  center?.classList.toggle('textBorder', app.textShadow === 'old');
  center?.classList.toggle('no-textBorder', app.textShadow === 'none');

  setStyle('setupstyles', cleanStyles(app.styles).styles);
  setStyle('customcss', [app.customCss, ...widgetCss(state)].join('\n'));

  applyGlobalFont(
    'customwidgetfont',
    app.widgetFont,
    '.greeting, .clock, .quote, .quoteauthor, .date, .weather, .photoInformationHolder, #center',
  );

  applyGlobalFont(
    'customsettingsfont',
    app.settingsFont,
    '.modal-content, .settings, .preferences, .marketplace, .welcome',
  );

  const photoFont = widgetFontRule(state.photoInfo.font, '', `${PHOTO} *, [data-photo-preview] *`);

  setStyle('customwidgetfonts', [...widgetFontRules(state), photoFont].join('\n'));
}

export function loadSettings() {
  applySettings();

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

import { cleanStyles } from '@mue/widget-kit/setup';

import { t } from '@/lib/i18n';
import { settingsStore, type Settings } from '@/lib/settings';
import { isExtension } from '@/lib/storage/backend';

import { fontStack, loadFont } from '@/features/settings/api/look/fonts';
import { widgetCss, widgetFamilies, widgetFonts } from '@/features/settings/api/look/widget-styles';
import { applyTabIcon } from '@/features/settings/api/tab-icon/tab-icon';
import { shadeOf, themeStyles } from '@/features/settings/api/theme/theme';
import type { Font } from '@/features/settings/app-settings';

const WIDGETS =
  '.greeting, .clock, .quote, .quoteauthor, .date, .weather, .photoInformationHolder, #center';

const SETTINGS = '.modal-content, .settings, .preferences, .marketplace, .welcome';

const DEMO_TITLE = document.title;

const STYLES_IN_ORDER = [
  'theme-colours',
  'setupstyles',
  'customcss',
  'customwidgetfont',
  'customsettingsfont',
  'customwidgetfonts',
] as const;

type StyleName = (typeof STYLES_IN_ORDER)[number];

function setStyle(name: StyleName, css: string) {
  const existing = document.getElementById(name);

  if (existing) {
    existing.textContent = css;
    return;
  }

  const style = document.createElement('style');

  const later = STYLES_IN_ORDER.slice(STYLES_IN_ORDER.indexOf(name) + 1)
    .map((other) => document.getElementById(other))
    .find((other) => other !== null);

  style.id = name;
  style.textContent = css;
  document.head.insertBefore(style, later ?? null);
}

const pageFont = ({ family, weight, style }: Font, selectors: string) => {
  return family
    ? `${selectors} { font-family: ${fontStack(family)} !important; font-weight: ${weight}; font-style: ${style}; }`
    : '';
};

export function applyTheme(app: Settings['app']) {
  const { classList } = document.body;
  const dark = shadeOf(app) === 'dark';

  classList.toggle('dark', dark);
  classList.toggle('light', !dark);
  setStyle('theme-colours', themeStyles(app));
}

export function followDeviceTheme() {
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  const follow = () => applyTheme(settingsStore.getState().app);

  device.addEventListener('change', follow);
  return () => device.removeEventListener('change', follow);
}

function applyTab({ tabName, tabIconStyle, tabIcon }: Settings['app']) {
  document.title = tabName || (isExtension ? t('app.tab_name') : DEMO_TITLE);
  applyTabIcon(tabIconStyle, tabIcon);
}

export function applyLook(settings: Settings = settingsStore.getState()) {
  const { app } = settings;
  const center = document.getElementById('center');

  applyTheme(app);
  applyTab(app);

  document.body.classList.toggle('no-animations', !app.animations);
  center?.classList.toggle('textBorder', app.textShadow === 'old');
  center?.classList.toggle('no-textBorder', app.textShadow === 'none');

  setStyle('setupstyles', cleanStyles(app.styles).styles);
  setStyle('customcss', [app.customCss, widgetCss(settings)].join('\n'));

  setStyle('customwidgetfont', pageFont(app.widgetFont, WIDGETS));
  setStyle('customsettingsfont', pageFont(app.settingsFont, SETTINGS));
  setStyle('customwidgetfonts', widgetFonts(settings));

  [app.widgetFont.family, app.settingsFont.family, ...widgetFamilies(settings)].forEach(loadFont);
}

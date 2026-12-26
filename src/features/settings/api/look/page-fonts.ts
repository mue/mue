import { fontStack } from '@/features/settings/api/look/fonts';
import type { Font } from '@/features/settings/app-settings';

const WIDGETS = [
  '#widgets',
  '.page-copy',
  '[data-widget-popup]',
  '[data-widget-picture]',
  '[data-widget-preview]',
  '[data-control="photo"]',
  '[data-photo-preview]',
];

const WIDGET_TEXT = ['.greeting', '.clock', '.quote', '.quoteauthor', '.date', '.weather'];

const DIALOGS = [
  '[role="dialog"]:not([data-widget-popup])',
  '[role="menu"]',
  '[role="listbox"]',
  '.settings',
];

const familyRule = (selectors: string[], { family }: Font) => {
  return `${selectors.join(', ')} { --text-font: ${family ? fontStack(family) : 'initial'}; }`;
};

const styleRule = (selectors: string[], { family, weight, style }: Font) => {
  return family ? `${selectors.join(', ')} { font-weight: ${weight}; font-style: ${style}; }` : '';
};

export function widgetFont(font: Font) {
  return [
    familyRule(WIDGETS, font),
    '[data-page-picture] { --text-font: initial; }',
    styleRule([...WIDGETS, ...WIDGET_TEXT], font),
  ]
    .filter(Boolean)
    .join('\n');
}

export function settingsFont(font: Font) {
  return [familyRule(['body'], font), styleRule(DIALOGS, font)].filter(Boolean).join('\n');
}

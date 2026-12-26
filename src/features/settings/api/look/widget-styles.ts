import { readScoped, type Settings } from '@/lib/settings';

import { fontStack } from '@/features/settings/api/look/fonts';
import { unsetFont, type Font } from '@/features/settings/app-settings';
import { isStyled, WIDGET_TYPES, type StyledType } from '@/features/widgets/registry/registry';

const TEXT: Partial<Record<StyledType, string[]>> = {
  greeting: ['.greeting'],
  time: ['.clock', '.analogclock *'],
  quote: ['.quote'],
  quoteInfo: ['.quoteauthor', '.author-content .title', '.author-content .subtitle'],
  date: ['.date'],
  message: ['.message', '.message *'],
};

const PHOTO = '[data-control="photo"]';

const boxesOf = (id: string) => [`[data-widget='${id}']`, `[data-widget-popup='${id}']`];

const styledWidgets = (settings: Settings) => {
  return settings.widgets.items.flatMap(({ id, type }) => (isStyled(type) ? [{ id, type }] : []));
};

function textOf(type: StyledType, id: string) {
  const targets = TEXT[type]?.map((target) => `[data-widget='${id}'] ${target}`);

  return [
    ...(targets ?? boxesOf(id).map((box) => `${box} *`)),
    ...(id === 'time' ? ['.date'] : []),
  ];
}

function fontRule(selectors: string[], font: Font, colour = '') {
  const rules = [
    font.family && `font-family: ${fontStack(font.family)} !important;`,
    font.weight !== unsetFont.weight && `font-weight: ${font.weight} !important;`,
    font.style !== unsetFont.style && `font-style: ${font.style} !important;`,
    colour && `color: ${colour} !important;`,
  ].filter(Boolean);

  return rules.length ? `${selectors.join(', ')} {${rules.join('')}}` : '';
}

const fontOf = (settings: Settings, type: StyledType, id: string) => {
  return readScoped(settings, `${type}.font`, id) as Font;
};

export function widgetFonts(settings: Settings) {
  const widgets = styledWidgets(settings).map(({ id, type }) => {
    const colour = TEXT[type] ? (readScoped(settings, `${type}.colour`, id) as string) : '';

    return fontRule(textOf(type, id), fontOf(settings, type, id), colour);
  });

  const photo = fontRule([`${PHOTO} *`, '[data-photo-preview] *'], settings.photoInfo.font);

  return [...widgets, photo].filter(Boolean).join('\n');
}

export function widgetFamilies(settings: Settings) {
  const fonts = styledWidgets(settings).map(({ id, type }) => fontOf(settings, type, id));

  return [...fonts, settings.photoInfo.font].map(({ family }) => family).filter(Boolean);
}

export function pageFamilies(settings: Settings) {
  const { widgetFont, settingsFont } = settings.app;
  const families = [widgetFont.family, settingsFont.family, ...widgetFamilies(settings)];

  return [...new Set(families.filter(Boolean))];
}

export function widgetCss(settings: Settings) {
  const blocks = [
    ...styledWidgets(settings).map(({ id, type }) => ({
      selectors: boxesOf(id),
      css: readScoped(settings, `${type}.css`, id) as string,
    })),
    { selectors: [PHOTO], css: settings.photoInfo.css },
  ];

  return blocks
    .filter(({ css }) => css.trim())
    .map(({ selectors, css }) => `${selectors.join(', ')} {\n${css.trim()}\n}`)
    .join('\n');
}

export const widgetStylesChanged = (settings: Settings, previous: Settings) => {
  return [...WIDGET_TYPES.filter(isStyled), 'photoInfo' as const].some((type) => {
    return (['font', 'colour', 'css'] as const).some((key) => {
      return settings[type][key] !== previous[type][key];
    });
  });
};

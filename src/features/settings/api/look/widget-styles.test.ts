import { expect, it } from 'vitest';

import { schema } from '@/lib/settings';

import {
  widgetCss,
  widgetFamilies,
  widgetFonts,
  widgetStylesChanged,
} from '@/features/settings/api/look/widget-styles';

const anton = { family: 'Anton', weight: '700', style: '' };

it('writes nothing for widgets without a look of their own', () => {
  expect(widgetFonts(schema)).toBe('');
  expect(widgetCss(schema)).toBe('');
  expect(widgetFamilies(schema)).toEqual([]);
});

it('gives a widget its own font, colour and CSS', () => {
  const settings = {
    ...schema,
    quote: { ...schema.quote, font: anton, colour: '#ff0000' },
    todo: { ...schema.todo, css: 'opacity: 0.5;' },
  };

  expect(widgetFonts(settings)).toBe(
    "[data-widget='quote'] .quote {font-family: 'Anton', 'Lexend Deca', sans-serif !important;font-weight: 700 !important;color: #ff0000 !important;}",
  );

  expect(widgetCss(settings)).toBe(
    "[data-widget='todo'], [data-widget-popup='todo'] {\nopacity: 0.5;\n}",
  );

  expect(widgetFamilies(settings)).toEqual(['Anton']);
});

it('notices when the font, colour or CSS of a widget changes', () => {
  const zoomed = { ...schema, time: { ...schema.time, zoom: 50 } };
  const styled = { ...schema, todo: { ...schema.todo, css: 'a' } };

  expect(widgetStylesChanged(zoomed, schema)).toBe(false);
  expect(widgetStylesChanged(styled, schema)).toBe(true);
});

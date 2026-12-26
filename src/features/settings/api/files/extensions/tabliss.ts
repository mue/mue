import type { Settings } from '@/lib/settings';

import { formatFill } from '@/features/background/media/look/fill';
import {
  dateFrom,
  languageOf,
  linksFrom,
  notesFrom,
  number,
  record,
  records,
  text,
  widget,
  within,
  zoneOf,
  type Imported,
  type ImportedWidget,
  type Values,
} from '@/features/settings/api/files/extensions/shared';
import type { Anchor } from '@/features/widgets/settings';

const FONT_SIZE = 24;
const WHITE = /^#f{3}(f{3})?$/i;

const PLACES: Record<string, Anchor> = {
  topLeft: 'top-left',
  topCentre: 'top',
  topRight: 'top-right',
  middleLeft: 'left',
  middleCentre: 'center',
  middleRight: 'right',
  bottomLeft: 'bottom-left',
  bottomCentre: 'bottom',
  bottomRight: 'bottom-right',
};

const third = (percent = 50) => (percent < 100 / 3 ? 0 : percent > 200 / 3 ? 2 : 1);

function placeOf({ position, xPercent, yPercent }: Values): Anchor {
  if (position !== 'free') {
    return PLACES[text(position)] ?? 'center';
  }

  const row = ['top', 'middle', 'bottom'][third(number(yPercent))];
  const column = ['Left', 'Centre', 'Right'][third(number(xPercent))];

  return PLACES[`${row}${column}`]!;
}

function lookOf({ colour, fontFamily, fontWeight, fontStyle, fontSize, scale }: Values) {
  const size = ((number(fontSize) ?? FONT_SIZE) / FONT_SIZE) * (number(scale) ?? 1);

  return {
    zoom: within(size * 100, 50, 300),
    colour: WHITE.test(text(colour)) ? '' : text(colour),
    font: {
      family: text(fontFamily),
      weight: number(fontWeight)?.toString() ?? '',
      style: text(fontStyle),
    },
  };
}

function weatherOf(data: Values) {
  const lat = number(data.latitude);
  const lon = number(data.longitude);

  const location =
    lat === undefined || lon === undefined
      ? null
      : { name: text(data.name) || `${lat.toFixed(1)} ${lon.toFixed(1)}`, lat, lon };

  return {
    location,
    type: data.showDetails ? ('expanded' as const) : ('standard' as const),
    tempFormat: data.units === 'us' ? ('fahrenheit' as const) : ('celsius' as const),
    forecast: data.showForecast === true,
  };
}

function linksOf(data: Values) {
  const columns = number(data.columns) ?? 1;

  return {
    newTab: data.linkOpenStyle === true,
    layout: columns > 1 ? 'grid' : 'flex',
    gridColumns: columns > 1 ? String(Math.min(6, columns)) : 'auto',
    links: linksFrom(
      records(data.links).map(({ name, url, iconConfig }) => ({
        name,
        url,
        icon: record(iconConfig).url,
      })),
    ),
  };
}

function convert(key: string, place: Anchor, data: Values): ImportedWidget[] | null {
  switch (key) {
    case 'widget/time':
      return [
        ...(data.hideTime
          ? []
          : [
              widget('time', place, {
                name: text(data.name),
                type: data.mode === 'analogue' ? 'analogue' : 'digital',
                format: data.hour12 ? 'twelvehour' : 'twentyfourhour',
                seconds: data.showSeconds === true,
                secondHand: data.showSeconds === true,
                timezone: zoneOf(data.timeZone),
              }),
            ]),
        ...(data.showDate
          ? [widget('date', place, { type: data.shortDate ? 'short' : 'long', dayOfWeek: true })]
          : []),
      ];
    case 'widget/greeting':
      return [widget('greeting', place, { name: text(data.name) })];
    case 'widget/links':
      return [widget('quicklinks', place, linksOf(data))];
    case 'widget/search':
      return [widget('search', place, { placeholder: text(data.placeholderText) })];
    case 'widget/weather':
      return [widget('weather', place, weatherOf(data))];
    case 'widget/todo':
      return [
        widget('todo', place, {
          items: records(data.items).map(({ id, contents, completed }) => ({
            id: text(id) || crypto.randomUUID(),
            value: text(contents),
            done: completed === true,
          })),
        }),
      ];
    case 'widget/notes':
      return [
        widget('notes', place, notesFrom(records(data.notes).map((note) => text(note.contents)))),
      ];
    case 'widget/quote':
      return [widget('quote', place), widget('quoteInfo', place)];
    case 'widget/message':
      return [
        widget('message', place, { messages: ((data.messages as unknown[]) ?? []).map(text) }),
      ];
    case 'widget/customText':
      return [widget('message', place, { messages: [text(data.text)] })];
    case 'widget/countdown':
    case 'widget/since':
      return [widget('countdown', place, { name: text(data.title), ...dateFrom(data.time) })];
    default:
      return null;
  }
}

function backgroundOf(file: Values): Partial<Settings['background']> {
  const { key, id, display } = record(file.background);
  const data = record(file[`data/${text(id)}`]);
  const { luminosity, blur } = record(display);

  const effects = {
    blur: within(number(blur) ?? 0, 0, 100),
    brightness: within(100 + Math.min(0, number(luminosity) ?? 0) * 100, 0, 100),
  };

  if (key === 'background/colour') {
    return { ...effects, type: 'colour', colour: text(data.colour) || '#3498db' };
  }

  if (key === 'background/gradient') {
    const colour = formatFill({
      type: data.type === 'radial-gradient' ? 'radial' : 'linear',
      angle: number(data.angle) ?? 0,
      stops: [
        { colour: text(data.from) || '#3498db', at: 0 },
        { colour: text(data.to) || '#9b59b6', at: 100 },
      ],
    });

    return { ...effects, type: data.isRandom ? 'random_gradient' : 'colour', colour };
  }

  return effects;
}

export const isTabliss = (file: Values) => {
  return file.version === 3 && text(record(file.background).key).startsWith('background/');
};

export function fromTabliss(file: Values): Imported {
  const found = Object.entries(file)
    .filter(([key]) => key.startsWith('widget/'))
    .map(([, value]) => record(value))
    .filter(({ key, display }) => key && !record(display).disabled)
    .toSorted((a, b) => (number(a.order) ?? 0) - (number(b.order) ?? 0))
    .map(({ id, key, display }) => {
      const converted = convert(
        text(key),
        placeOf(record(display)),
        record(file[`data/${text(id)}`]),
      );

      return converted?.map((item) => ({
        ...item,
        settings: { ...item.settings, ...lookOf(record(display)) },
      }));
    });

  return {
    app: {
      ...languageOf(file.locale),
      timezone: zoneOf(file.timeZone),
    },
    background: backgroundOf(file),
    photos: [],
    widgets: found.flatMap((widgets) => widgets ?? []),
    skipped: found.filter((widgets) => !widgets).length,
  };
}

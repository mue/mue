import type { Settings } from '@/lib/settings';
import { isValidUrl } from '@/utils/links/is-valid-url';

import type { Texture } from '@/features/background/media/look/texture';
import {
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

const FREQUENCIES = {
  tabs: 'refresh',
  hour: 'hour',
  day: 'day',
  period: 'day',
  pause: 'day',
} as const;

const THEMES = { enable: 'dark', disable: 'light', auto: 'auto', system: 'auto' } as const;

const TEXTURES: Record<string, Texture> = {
  grain: 'grain',
  vectorGrain: 'grain',
  verticalDots: 'dots',
  diagonalDots: 'dots',
  grid: 'grid',
  diagonalLines: 'lines',
  diagonalStripes: 'lines',
};

const ORDER = ['searchbar', 'time', 'main', 'quicklinks', 'notes', 'quotes', 'pomodoro'] as const;

type Name = (typeof ORDER)[number];

const pick = <T>(choices: Record<string, T>, value: unknown): T | undefined => {
  return Object.hasOwn(choices, text(value)) ? choices[text(value)] : undefined;
};

function layoutOf(file: Values) {
  const { selection, layouts } = record(file.move);
  const saved = record(record(layouts)[text(selection)]).grid;
  const grid = Array.isArray(saved) ? saved.filter(Array.isArray) : [];
  const order = [...new Set(grid.flat())];

  const placeOf = (name: Name): Anchor => {
    const row = grid.find((cells) => cells.includes(name)) ?? [];

    if (row.length < 2 || row.every((cell) => cell === name)) {
      return 'center';
    }

    return row[0] === name ? 'left' : row.at(-1) === name ? 'right' : 'center';
  };

  const rank = (name: Name) => {
    return order.includes(name) ? order.indexOf(name) : order.length + ORDER.indexOf(name);
  };

  return { placeOf, names: ORDER.toSorted((a, b) => rank(a) - rank(b)) };
}

function clocks(file: Values, place: Anchor): ImportedWidget[] {
  const clock = record(file.clock);
  const hide = record(file.hide);
  const face = text(record(file.analogstyle).face);
  const format = clock.ampm ? 'twelvehour' : 'twentyfourhour';

  const cities = records(file.worldclocks)
    .filter(({ timezone }) => zoneOf(timezone) !== 'auto')
    .map(({ timezone, region }, index) => ({
      id: `${text(timezone)}-${index}`,
      zone: text(timezone),
      name: text(region),
    }));

  return [
    ...(hide.clock
      ? []
      : [
          widget('time', place, {
            type: clock.analog ? 'analogue' : 'digital',
            format,
            seconds: clock.seconds === true,
            secondHand: clock.seconds === true,
            timezone: zoneOf(clock.timezone),
            zoom: within((number(clock.size) ?? 1) * 100, 50, 300),
            numbers: face === 'number' ? 'numbers' : face === 'roman' ? 'roman' : 'none',
            marks: face === 'marks' ? 'hours' : 'none',
          }),
        ]),
    ...(clock.worldclocks && cities.length
      ? [widget('time', place, { type: 'world', format, cities, worldLayout: 'row' })]
      : []),
    ...(hide.date
      ? []
      : [
          widget('date', place, {
            dayOfWeek: true,
            format: file.dateformat === 'us' ? 'MDY' : file.dateformat === 'cn' ? 'YMD' : 'DMY',
          }),
        ]),
  ];
}

function greetingAndWeather(file: Values, place: Anchor): ImportedWidget[] {
  const hide = record(file.hide);
  const weather = record(file.weather);
  const custom = record(file.greetingscustom);
  const city = text(weather.city);
  const name = text(file.greeting);

  const message = (part: string) => {
    return file.greetingsmode === 'custom'
      ? text(custom[part])
          .replace(/[\s,]*\$name/, '')
          .trim()
      : '';
  };

  return [
    ...(hide.greetings
      ? []
      : [
          widget('greeting', place, {
            name,
            messages: {
              morning: message('morning'),
              afternoon: message('afternoon'),
              evening: message('evening'),
              night: message('night'),
            },
          }),
        ]),
    ...(hide.weatherdesc && hide.weathericon
      ? []
      : [
          widget('weather', place, {
            location: city ? { name: city } : null,
            tempFormat: weather.unit === 'imperial' ? 'fahrenheit' : 'celsius',
            forecast: weather.forecast === 'always',
          }),
        ]),
  ];
}

function linksWidget(file: Values, place: Anchor) {
  const { on, groups } = record(file.linkgroups);
  const names = Array.isArray(groups) ? groups.map(text) : [];
  const grouped = on === true && names.length > 1;

  const entries = Object.entries(file)
    .filter(([key]) => key.startsWith('links'))
    .map(([, value]) => record(value))
    .filter((entry) => text(entry._id));

  const folders = new Map(
    entries.filter((entry) => entry.folder).map((entry) => [text(entry._id), entry]),
  );

  const groupOf = (parent: string) => text(folders.get(parent)?.parent ?? parent) || 'default';

  const position = (entry: Values): number[] => {
    const folder = folders.get(text(entry.parent));

    return [
      names.indexOf(groupOf(text(entry.parent))),
      ...(folder ? [number(folder.order) ?? 0] : []),
      number(entry.order) ?? 0,
    ];
  };

  const byPosition = (a: Values, b: Values) => {
    const [first, second] = [position(a), position(b)];
    const index = first.findIndex((value, at) => value !== second[at]);

    return index === -1 ? -1 : (first[index] ?? 0) - (second[index] ?? 0);
  };

  const links = entries
    .filter((entry) => !entry.folder)
    .toSorted(byPosition)
    .map(({ title, url, icon, parent }) => ({
      name: title,
      url,
      icon: record(icon).type === 'url' ? record(icon).value : '',
      groupId: grouped ? groupOf(text(parent)) : null,
    }));

  return widget('quicklinks', place, {
    links: linksFrom(links),
    groups: grouped ? names.map((name) => ({ id: name, name })) : [],
    grouped,
    newTab: file.linknewtab === true,
    style: file.linkstyle === 'text' ? 'text_only' : 'icon',
  });
}

function quotesOf(quotes: Values, place: Anchor): ImportedWidget[] {
  const rows = Array.isArray(quotes.userlist)
    ? quotes.userlist.map((row) => (Array.isArray(row) ? row.map(text).join(',') : ''))
    : text(quotes.userlist).split('\n');

  const custom = rows
    .map((row) => {
      const [author = '', ...rest] = row.split(',');

      return { author: author.trim(), quote: rest.join(',').trim() };
    })
    .filter(({ quote }) => quote);

  return [
    widget('quote', place, {
      custom,
      type: quotes.type === 'user' && custom.length ? 'custom' : 'quote_pack',
      frequency: pick(FREQUENCIES, quotes.frequency) ?? 'day',
    }),
    ...(quotes.author ? [widget('quoteInfo', place)] : []),
  ];
}

function convert(name: Name, file: Values, place: Anchor): ImportedWidget[] {
  const part = record(file[name]);

  switch (name) {
    case 'time':
      return file.time === false ? [] : clocks(file, place);
    case 'main':
      return file.main === false ? [] : greetingAndWeather(file, place);
    case 'quicklinks':
      return file.quicklinks === false ? [] : [linksWidget(file, place)];
    case 'notes':
      return part.on ? [widget('notes', place, notesFrom([text(part.text)]))] : [];
    case 'quotes':
      return part.on ? quotesOf(part, place) : [];
    case 'searchbar': {
      const placeholder = text(part.placeholder);

      return part.on
        ? [
            widget('search', place, {
              placeholder: placeholder.startsWith('--') ? '' : placeholder,
            }),
          ]
        : [];
    }
    case 'pomodoro': {
      const lengths = record(part.timeFor);
      const minutes = (key: string, fallback: number) => {
        return within((number(lengths[key]) ?? fallback * 60) / 60, 1, 999);
      };

      return part.on
        ? [
            widget('pomodoro', place, {
              work: minutes('pomodoro', 25),
              shortBreak: minutes('break', 5),
              longBreak: minutes('longbreak', 20),
              sound: part.sound !== false,
            }),
          ]
        : [];
    }
  }
}

function backgroundOf(file: Values, photos: string[]): Partial<Settings['background']> {
  const { type, blur, bright, frequency, color, texture } = record(file.backgrounds);
  const { type: textureName, opacity } = record(texture);
  const chosen = pick(TEXTURES, textureName);

  return {
    blur: within(number(blur) ?? number(file.background_blur) ?? 0, 0, 100),
    brightness: within((number(bright) ?? number(file.background_bright) ?? 0.8) * 100, 0, 100),
    frequency: pick(FREQUENCIES, frequency) ?? 'hour',
    ...(type === 'color' && { type: 'colour', colour: text(color) || '#185A63' }),
    ...(photos.length > 0 && { type: 'custom' }),
    ...(chosen && {
      texture: chosen,
      textureAmount: within((number(opacity) ?? 0.2) * 100, 0, 100),
    }),
  };
}

export const isBonjourr = (file: Values) => {
  const { browser, version } = record(file.about);

  return Boolean(text(browser) && text(version)) && 'clock' in file && 'linkstyle' in file;
};

export function fromBonjourr(file: Values): Imported {
  const { placeOf, names } = layoutOf(file);
  const { family, weight } = record(file.font);
  const { type, urls } = record(file.backgrounds);

  const photos =
    type === 'urls'
      ? text(urls)
          .split('\n')
          .map((url) => url.trim())
          .filter(isValidUrl)
      : [];

  return {
    app: {
      ...languageOf(file.lang),
      theme: pick(THEMES, file.dark) ?? 'auto',
      tabName: text(file.tabtitle),
      ...(text(family) && {
        widgetFont: { family: text(family), weight: String(weight ?? 400), style: 'normal' },
      }),
    },
    background: backgroundOf(file, photos),
    photos,
    widgets: names.flatMap((name) => convert(name, file, placeOf(name))),
    skipped: 0,
  };
}

import type { Settings } from '@/lib/settings';
import { isValidUrl } from '@/utils/is-valid-url';

import { formatFill } from '@/features/background/media/fill';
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
} from '@/features/settings/api/extensions/shared';
import type { Anchor } from '@/features/widgets/settings';

const MODES = ['Curated', 'Color', 'Image', 'ImageUrl', 'Unsplash'];
const GRADIENTS = ['Vertical', 'Horizontal', 'Radial'];
const GRID_WIDTH = 15;

const box = (item: Values) => {
  const { x, y } = record(item.position);
  const { x: width } = record(item.size);

  return { x: number(x) ?? 0, y: number(y) ?? Infinity, width: number(width) ?? GRID_WIDTH };
};

function placeIn(columns: number, item: Values): Anchor {
  const { x, width } = box(item);
  const middle = (x + width / 2) / columns;

  if (width > columns / 2) {
    return 'center';
  }

  return middle < 0.4 ? 'left' : middle > 0.6 ? 'right' : 'center';
}

function weatherOf({ location, unit, display }: Values) {
  const { name, latitude, longitude } = record(location);

  return {
    location: text(name)
      ? { name: text(name), lat: number(latitude), lon: number(longitude) }
      : null,
    tempFormat:
      unit === 1 || unit === 'Fahrenheit' ? ('fahrenheit' as const) : ('celsius' as const),
    forecast: record(display).showDailyForecast === true,
  };
}

function linksIn(props: Values) {
  const links = Array.isArray(props.links)
    ? records(props.links)
    : records(props.sections).flatMap((section) => records(section.links));

  return links.flatMap((link) => [link, ...records(link.children)]);
}

function convert(
  type: string,
  place: Anchor,
  props: Values,
  file: Values,
): ImportedWidget[] | null {
  switch (type) {
    case 'Clock':
      return [
        widget('time', place, {
          format: props.hour12 || file.timeFormat === '12' ? 'twelvehour' : 'twentyfourhour',
          seconds: props.showSeconds === true,
          timezone: zoneOf(props.timeZone),
        }),
        ...(props.dateStyle && props.dateStyle !== 'None'
          ? [widget('date', place, { dayOfWeek: true })]
          : []),
      ];
    case 'Greeting':
      return [widget('greeting', place, { name: text(props.name) || text(file.name) })];
    case 'Search':
      return [widget('search', place)];
    case 'Links':
      return [
        widget('quicklinks', place, {
          newTab: props.openInNewTab === true,
          links: linksFrom(
            linksIn(props).map(({ title, url, icon }) => ({ name: title, url, icon })),
          ),
        }),
      ];
    case 'Button':
      return [
        widget('quicklinks', place, {
          links: linksFrom([{ name: props.text, url: props.url, icon: props.icon }]),
        }),
      ];
    case 'Weather':
      return [widget('weather', place, weatherOf(props))];
    case 'TodoList':
      return [
        widget('todo', place, {
          items: records(props.list).map(({ id, text: value, completed }) => ({
            id: text(id) || crypto.randomUUID(),
            value: text(value),
            done: completed === true,
          })),
        }),
      ];
    case 'Notes':
      return [widget('notes', place, notesFrom([text(props.notes)]))];
    case 'Quotes':
      return [widget('quote', place), widget('quoteInfo', place)];
    case 'Text':
      return [widget('message', place, { messages: [text(props.text)] })];
    case 'Countdown':
      return records(props.events).map(({ title, datetime }) => {
        return widget('countdown', place, { name: text(title), ...dateFrom(datetime) });
      });
    case 'Feed': {
      const sources = Array.isArray(props.sources) ? records(props.sources) : [props];

      return [
        widget('news', place, {
          feeds: sources
            .filter(({ url }) => isValidUrl(text(url)))
            .map(({ url, title }) => ({
              url: text(url),
              title: text(title) || new URL(text(url)).hostname,
            })),
        }),
      ];
    }
    case 'IFrame':
      return isValidUrl(text(props.url))
        ? [widget('embed', place, { url: text(props.url) })]
        : null;
    default:
      return null;
  }
}

function photosOf(mode: string, values: Values, file: Values) {
  if (mode === 'ImageUrl') {
    return [text(values.url)].filter(isValidUrl);
  }

  if (mode !== 'Image') {
    return [];
  }

  const images = Array.isArray(values.images) ? values.images : [values.image];

  return images
    .map((image) => text(record(image).key) || text(image))
    .map((key) => text(record(file[key] ?? file[`large-${key}`]).data))
    .filter((data) => data.startsWith('data:image/'));
}

function backgroundOf(mode: string, values: Values, photos: string[]) {
  const effects: Partial<Settings['background']> = {
    blur: within(number(values.blur) ?? 0, 0, 100),
    brightness: within(number(values.brightnessDark) ?? 100, 0, 100),
  };

  if (mode === 'Color') {
    return { ...effects, type: 'colour' as const, colour: text(values.color) || '#336699' };
  }

  const stops = records(values.gradientColors).map(({ color, stop }, index, all) => ({
    colour: text(color),
    at: number(stop) ?? Math.round((index / Math.max(1, all.length - 1)) * 100),
  }));

  if (mode === 'Gradient' && stops.length) {
    const { gradientType } = values;
    const kind = typeof gradientType === 'number' ? GRADIENTS[gradientType] : gradientType;

    const colour = formatFill({
      type: kind === 'Radial' ? 'radial' : 'linear',
      angle: kind === 'Horizontal' ? 90 : 180,
      stops,
    });

    return { ...effects, type: 'colour' as const, colour };
  }

  return photos.length ? { ...effects, type: 'custom' as const } : effects;
}

export const isRenewedTab = (file: Values) => {
  const { widgets } = file;

  return (
    Array.isArray(widgets) &&
    ('background' in file || 'grid_settings' in file || 'locale' in file) &&
    widgets.every((item) => text(record(item).type) && 'size' in record(item))
  );
};

export function fromRenewedTab(file: Values): Imported {
  const items = records(file.widgets).toSorted((a, b) => {
    const [first, second] = [box(a), box(b)];

    return first.y === second.y ? first.x - second.x : first.y - second.y;
  });

  const columns = Math.max(...items.map((item) => box(item).x + box(item).width), 1);

  const found = items.map((item) => {
    const props = record(item.props ?? file[`widget-state-${String(item.id)}`]);
    const colour = text(record(item.theme).textColor);

    return convert(text(item.type), placeIn(columns, item), props, file)?.map((converted) => ({
      ...converted,
      settings: { ...converted.settings, ...(colour && colour !== '#ffffff' && { colour }) },
    }));
  });

  const { mode, values } = record(file.background);
  const name = typeof mode === 'number' ? (MODES[mode] ?? '') : text(mode);
  const photos = photosOf(name, record(values), file);

  return {
    app: languageOf(file.locale),
    background: backgroundOf(name, record(values), photos),
    photos,
    widgets: found.flatMap((widgets) => widgets ?? []),
    skipped: found.filter((widgets) => !widgets).length,
  };
}

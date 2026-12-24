import { FREQUENCY_INTERVALS, type Frequency } from '@/lib/frequency-manager';
import { normalizeLanguage } from '@/lib/i18n';
import { read, schema, type Settings } from '@/lib/settings';
import { moveNavbar, withoutButtons, type Navbar } from '@/lib/settings/navbar';
import { separateQuoteInfo } from '@/lib/settings/quote-info';
import { isExtension, type StoredValues } from '@/lib/storage/backend';
import { parse, parseList, parseRecord } from '@/utils/parse';

import { importBackgrounds } from '@/features/background/api/custom-background-db';
import offlineImages from '@/features/background/offline-images.json';
import { legacyLibrary } from '@/features/marketplace/api/legacy-library';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { upgradeLinks } from '@/features/quicklinks/api/upgrade-links';
import { embedSettings } from '@/features/widgets/embed-widget';
import { widgetSettings, type WidgetItem } from '@/features/widgets/settings';

type Flat = Record<string, string>;

const SETTING_KEYS: Record<string, string> = {
  time: 'time.enabled',
  greeting: 'greeting.enabled',
  background: 'background.enabled',
  quote: 'quote.enabled',
  searchBar: 'search.enabled',
  blur: 'background.blur',
  brightness: 'background.brightness',
  zero: 'time.zeroPadded',
  events: 'greeting.events',
  greetingName: 'greeting.name',
  defaultGreetingMessage: 'greeting.defaultMessage',
  refresh: 'navbar.refresh',
  view: 'navbar.maximise',
  date: 'date.enabled',
  timeType: 'time.type',
  dateFormat: 'date.shortFormat',
  shortFormat: 'date.shortSeparator',
  toastDisplayTime: 'app.toastDuration',
  theme: 'app.theme',
  timeformat: 'time.format',
  quicklinksenabled: 'quicklinks.enabled',
  weatherEnabled: 'weather.enabled',
  tempformat: 'weather.tempFormat',
  authorImg: 'quote.authorImage',
  authorLink: 'quote.authorLink',
  bgtransition: 'background.transition',
  backgroundVideoLoop: 'background.videoLoop',
  backgroundVideoMute: 'background.videoMute',
  quicklinkstooltip: 'quicklinks.tooltip',
  notesEnabled: 'notes.enabled',
  showlocation: 'weather.extraInfo.showLocation',
  minuteHand: 'time.analogue.minuteHand',
  hourHand: 'time.analogue.hourHand',
  datezero: 'date.zeroPadded',
  backgroundFrequency: 'background.frequency',
  quoteFrequency: 'quote.frequency',
  backgroundFilter: 'background.filter',
  photoInformation: 'background.photoInformation',
  backgroundFilterAmount: 'background.filterAmount',
  stats: 'stats.enabled',
  localeFormatting: 'app.localeFormatting',
  offlineMode: 'app.offlineMode',
  animations: 'app.animations',
  widgetStyle: 'app.widgetStyle',
  backgroundExclude: 'background.exclude',
  photoMap: 'background.photoMap',
  appsEnabled: 'navbar.apps.enabled',
  applinks: 'navbar.apps.links',
  customEvents: 'greeting.customEvents',
  authorDetails: 'quote.authorDetails',
  marketplaceDDGProxy: 'app.imageProxy',
  message: 'message.enabled',
  messages: 'message.messages',
  zoomMessage: 'message.zoom',
  voiceSearch: 'search.voice',
  searchFocus: 'search.focus',
  zoomGreeting: 'greeting.zoom',
  timezone: 'app.timezone',
  birthdayenabled: 'greeting.birthday.enabled',
  birthday: 'greeting.birthday.date',
  birthdayage: 'greeting.birthday.showAge',
  seconds: 'time.seconds',
  zoomClock: 'time.zoom',
  roundClock: 'time.analogue.round',
  minuteMarks: 'time.analogue.minuteMarks',
  hourMarks: 'time.analogue.hourMarks',
  secondHand: 'time.analogue.secondHand',
  hourColour: 'time.verticalColours.hour',
  minuteColour: 'time.verticalColours.minute',
  secondColour: 'time.verticalColours.second',
  weeknumber: 'date.weekNumber',
  dateType: 'date.type',
  datenth: 'date.ordinal',
  dayofweek: 'date.dayOfWeek',
  longFormat: 'date.longFormat',
  zoomDate: 'date.zoom',
  zoomWeather: 'weather.zoom',
  cloudiness: 'weather.extraInfo.cloudiness',
  windspeed: 'weather.extraInfo.windSpeed',
  windDirection: 'weather.extraInfo.windDirection',
  atmosphericpressure: 'weather.extraInfo.atmosphericPressure',
  weatherdescription: 'weather.extraInfo.description',
  visibility: 'weather.extraInfo.visibility',
  humidity: 'weather.extraInfo.humidity',
  zoomNavbar: 'navbar.zoom',
  navbarHover: 'navbar.hover',
  todoEnabled: 'todo.enabled',
  notes: 'notes.text',
  todo: 'todo.items',
  appsPinned: 'navbar.apps.pinned',
  quicklinksnewtab: 'quicklinks.newTab',
  quickLinksStyle: 'quicklinks.style',
  zoomQuicklinks: 'quicklinks.zoom',
  zoomQuote: 'quote.zoom',
  mapCrosshair: 'background.mapCrosshair',
  customcss: 'app.customCss',
  tabName: 'app.tabName',
  customBackgroundColour: 'background.colour',
  customImageSort: 'background.customSort',
  syncSettings: 'app.sync',
  font: 'app.widgetFont.family',
  fontweight: 'app.widgetFont.weight',
  fontstyle: 'app.widgetFont.style',
  greetingColor: 'greeting.colour',
  greetingFont: 'greeting.font.family',
  greetingFontWeight: 'greeting.font.weight',
  greetingFontStyle: 'greeting.font.style',
  clockColor: 'time.colour',
  clockFont: 'time.font.family',
  clockFontWeight: 'time.font.weight',
  clockFontStyle: 'time.font.style',
  quoteColor: 'quote.colour',
  quoteFont: 'quote.font.family',
  quoteFontWeight: 'quote.font.weight',
  quoteFontStyle: 'quote.font.style',
  widgetFont: 'app.widgetFont.family',
  widgetFontWeight: 'app.widgetFont.weight',
  widgetFontStyle: 'app.widgetFont.style',
  settingsFont: 'app.settingsFont.family',
  settingsFontWeight: 'app.settingsFont.weight',
  settingsFontStyle: 'app.settingsFont.style',
  quicklinks_layoutMode: 'quicklinks.layout',
  quicklinks_gridColumns: 'quicklinks.gridColumns',
  quicklinks_gridRows: 'quicklinks.gridRows',
  quicklinks_groupingEnabled: 'quicklinks.grouping.enabled',
  quicklinks_bookmarkSyncEnabled: 'quicklinks.bookmarkSync.enabled',
};

const WEATHER_TYPES = ['basic', 'standard', 'expanded', 'custom'] as const;
const TEXT_SHADOWS: Record<string, string> = { true: 'old', false: 'none' };

const LANGUAGES: Record<string, string> = { pt_PT: 'pt' };

const RENAMED_FREQUENCIES = [
  { key: 'backgroundchange', current: 'backgroundFrequency', path: 'background.frequency' },
  { key: 'quotechange', current: 'quoteFrequency', path: 'quote.frequency' },
];

function decode(fallback: unknown, raw: string): unknown {
  if (typeof fallback === 'boolean') {
    return raw === 'true' || (raw !== 'false' && fallback);
  }

  if (typeof fallback === 'number') {
    const value = raw.trim() ? Number(raw) : NaN;

    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof fallback === 'string') {
    return raw;
  }

  return Array.isArray(fallback) ? parseList(raw, fallback) : parse(raw, fallback);
}

function frequencyOf(raw: string): Frequency {
  const interval = Number(raw) || 0;
  const slowestFirst = Object.entries(FREQUENCY_INTERVALS).toReversed();
  const [name] = slowestFirst.find(([, time]) => interval >= time) ?? ['refresh'];

  return name as Frequency;
}

function assign(target: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  const last = keys.pop()!;
  let node = target;

  for (const key of keys) {
    node = (node[key] ??= {}) as Record<string, unknown>;
  }

  node[last] = value;
}

const isLegacyKey = (key: string) => !key.includes(':');
const MARKERS = new Set(['firstRun', 'showWelcome', 'installed', 'statsData']);

type LegacyEmbed = {
  key: string;
  id?: string;
  name: string;
  url: string;
  position?: string;
  renderAbove?: boolean;
};

const EMBED_CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;

function upgradeEmbed(embed: LegacyEmbed): WidgetItem {
  const anchor =
    embed.position === 'center'
      ? null
      : (EMBED_CORNERS.find((corner) => corner === embed.position) ?? 'top-right');

  return {
    id: `embed-${embed.key}`,
    type: 'embed',
    position: anchor && { anchor, x: 20, y: 20 },
    width: anchor ? 300 : 800,
    height: 400,
    settings: {
      ...embedSettings,
      name: embed.name,
      url: embed.url,
      renderAbove: embed.renderAbove ?? false,
      elementId: embed.id || embed.key,
    },
  };
}

function upgradeWidgets(flat: Flat): WidgetItem[] {
  const order = parseList<string>(flat.order);
  const embeds = parseList<LegacyEmbed>(flat.customWidgets);

  const rank = ({ id }: WidgetItem) => {
    const index = order.indexOf(id);

    return index === -1 ? order.length : index;
  };

  return [
    ...withoutButtons(widgetSettings.items).toSorted((a, b) => rank(a) - rank(b)),
    ...embeds.map(upgradeEmbed),
  ];
}

function customQuotes(flat: Flat) {
  const raw = flat.customQuote;

  if (!raw) {
    return [];
  }

  const parsed = parse<unknown>(raw, null);

  if (Array.isArray(parsed)) {
    return (parsed as ({ quote?: string; author?: string } | null)[]).map((entry) => ({
      quote: entry?.quote ?? '',
      author: entry?.author ?? '',
    }));
  }

  return [{ quote: raw, author: flat.customQuoteAuthor ?? '' }];
}

function weatherLocation(raw: string) {
  const location = parse<unknown>(raw, raw);

  return typeof location === 'object' && location !== null && 'name' in location
    ? location
    : { name: raw };
}

export function legacySettings(flat: Flat): Settings & { navbar?: Navbar } {
  const settings: Record<string, unknown> = {};

  for (const [key, path] of Object.entries(SETTING_KEYS)) {
    const raw = flat[key];

    if (raw !== undefined) {
      assign(settings, path, decode(read(schema, path), raw));
    }
  }

  for (const { key, current, path } of RENAMED_FREQUENCIES) {
    const raw = flat[key];

    if (raw !== undefined && flat[current] === undefined) {
      assign(settings, path, frequencyOf(raw));
    }
  }

  const config = parseRecord<unknown>(flat.quicklinks_config);
  const fromConfig: Record<string, string> = {
    layoutMode: 'quicklinks.layout',
    gridColumns: 'quicklinks.gridColumns',
    gridRows: 'quicklinks.gridRows',
    groupingEnabled: 'quicklinks.grouping.enabled',
    showGroupHeaders: 'quicklinks.grouping.showHeaders',
    collapsibleGroups: 'quicklinks.grouping.collapsible',
    bookmarkSyncEnabled: 'quicklinks.bookmarkSync.enabled',
    bookmarkFolderId: 'quicklinks.bookmarkSync.folderId',
    syncDirection: 'quicklinks.bookmarkSync.direction',
    lastSyncTimestamp: 'quicklinks.bookmarkSync.lastSync',
  };

  for (const [key, path] of Object.entries(fromConfig)) {
    const value = config[key];

    if (value === undefined) {
      continue;
    }

    assign(
      settings,
      path,
      typeof value === 'number' && path.includes('grid') ? String(value) : value,
    );
  }

  if (flat.quicklinks !== undefined) {
    assign(settings, 'quicklinks.links', upgradeLinks(parseList<QuickLink>(flat.quicklinks)));
  }

  if (flat.quicklinks_groups !== undefined) {
    assign(settings, 'quicklinks.groups', parseList(flat.quicklinks_groups));
  }

  if (flat.order !== undefined || flat.customWidgets !== undefined) {
    assign(settings, 'widgets.items', upgradeWidgets(flat));
  }

  if (flat.customQuote !== undefined) {
    assign(settings, 'quote.custom', customQuotes(flat));
  }

  if (flat.language) {
    assign(settings, 'app.language', normalizeLanguage(LANGUAGES[flat.language] ?? flat.language));
  }

  if (flat.textBorder) {
    assign(settings, 'app.textShadow', TEXT_SHADOWS[flat.textBorder] ?? flat.textBorder);
  }

  if (flat.quickLinksStyle === 'text') {
    assign(settings, 'quicklinks.style', 'text_only');
  }

  if (!flat.quickLinksStyle && flat.api_migration_completed) {
    assign(settings, 'quicklinks.style', 'card');
  }

  if (flat.refreshOption) {
    assign(settings, 'navbar.refreshOption', flat.refreshOption);
  }

  if (flat.notes !== undefined || flat.notesEnabled !== undefined) {
    assign(settings, 'notes.enabled', flat.notesEnabled !== 'false' && Boolean(flat.notes?.trim()));
  }

  if (flat.notesEnabled !== undefined || flat.todoEnabled !== undefined || flat.notes) {
    assign(settings, 'navbar.keepOpen', {
      notes: flat.notesPinned === 'true',
      todo: flat.todoPinned === 'true',
    });
  }

  if (flat.backgroundType) {
    assign(
      settings,
      'background.type',
      flat.backgroundType === 'api' ? 'photo_pack' : flat.backgroundType,
    );
  }

  if (flat.quoteType) {
    assign(settings, 'quote.type', flat.quoteType === 'custom' ? 'custom' : 'quote_pack');
  }

  const weatherType = WEATHER_TYPES[Number(flat.weatherType) - 1];

  if (weatherType) {
    assign(settings, 'weather.type', weatherType);
  }

  if (flat.location) {
    assign(settings, 'weather.location', weatherLocation(flat.location));
  }

  return settings as ReturnType<typeof legacySettings>;
}

function presetBackup(flat: Flat) {
  const backup = parseList<{ name: string; value: string | null }>(flat.backup_settings);

  if (!backup.length) {
    return null;
  }

  return legacySettings(
    stringify(Object.fromEntries(backup.map((entry) => [entry.name, entry.value]))),
  );
}

function favouriteQuote(raw: string | undefined) {
  if (!raw) {
    return null;
  }

  const end = raw.lastIndexOf(' - ');
  const quote = end === -1 ? raw : raw.slice(0, end);
  const name = end === -1 ? '' : raw.slice(end + 3);
  const author = ['null', 'undefined'].includes(name) ? '' : name;

  return { quote, author, realAuthor: author || null, needsAuthorData: Boolean(author) };
}

const RENUMBERED_IMAGES: Record<string, number> = {
  'Ryan Hutton 2': 1,
  'Francesco De Tommaso 3': 2,
  'Andy Vu 4': 3,
  'Sergi Ferrete 9': 4,
  'Pixabay 12': 5,
};

const OFFLINE_IMAGE = /^.*src\/assets\/offline-images\/(\d+)\.webp$/;

function favouritePhoto(raw: string | undefined) {
  const photo = parse<{ url?: string; credit?: string } | null>(raw, null);

  if (!photo?.url) {
    return null;
  }

  const [, match] = OFFLINE_IMAGE.exec(photo.url) ?? [];

  if (!match) {
    return photo;
  }

  const credit = photo.credit as keyof typeof offlineImages | undefined;
  const image = Number(match);
  const kept = !credit || offlineImages[credit]?.photo.includes(image);
  const current = kept ? image : RENUMBERED_IMAGES[`${credit} ${image}`];

  return current ? { ...photo, url: `offline-images/${current}.webp` } : null;
}

export function fromLegacy(flat: Flat): StoredValues {
  const settings = legacySettings(flat);
  const values: StoredValues = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  Object.assign(values, {
    ...legacyLibrary(flat),
    'library:presetBackup': presetBackup(flat),
    'stats:data': parseRecord(flat.statsData),
    'stats:achievements': parseList(flat.achievements),
    'stats:achievementTimestamps': parseRecord(flat.achievementTimestamps),
    'state:app': {
      showWelcome: flat.showWelcome === 'true',
      defaultPacksPending: true,
      librarySort: flat.sortAddons || 'newest',
      libraryView: flat.addonsViewType === 'list' ? 'list' : 'grid',
    },
    'state:background:favourite': favouritePhoto(flat.favourite),
    'state:quote:favourite': favouriteQuote(flat.favouriteQuote),
  });

  const complete = { ...values, ...moveNavbar(values, { settingsInCorner: true }) };

  return { ...complete, ...separateQuoteInfo(complete) };
}

export const stringify = (values: Record<string, unknown>): Flat => {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]),
  );
};

export const isLegacyExport = (data: Record<string, unknown>) => {
  return !('version' in data) && Object.keys(data).some((key) => key in SETTING_KEYS);
};

const UPGRADED_AT = 'state:upgradedAt';
const KEEP_LEGACY_FOR = 30 * FREQUENCY_INTERVALS.day;

const legacyKeys = () => {
  return typeof localStorage === 'undefined' ? [] : Object.keys(localStorage).filter(isLegacyKey);
};

function readLegacyStorage(): Flat | null {
  const keys = legacyKeys();

  if (!keys.some((key) => key in SETTING_KEYS || MARKERS.has(key))) {
    return null;
  }

  return Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key) ?? '']));
}

export function customBackgrounds(flat: Flat) {
  const raw = flat.customBackground?.trim();

  if (!raw) {
    return [];
  }

  const saved = parse<unknown>(raw, raw);

  return (Array.isArray(saved) ? saved : [raw]).filter(
    (url): url is string => typeof url === 'string' && url !== '',
  );
}

export function forgetLegacy() {
  if (!isExtension) {
    return;
  }

  for (const key of legacyKeys()) {
    localStorage.removeItem(key);
  }
}

export function forgetOldLegacy(values: StoredValues, now = Date.now()): StoredValues {
  const upgradedAt = values[UPGRADED_AT];

  if (typeof upgradedAt !== 'number' || now - upgradedAt < KEEP_LEGACY_FOR) {
    return {};
  }

  forgetLegacy();
  return { [UPGRADED_AT]: undefined };
}

export async function upgradeLegacy(values: StoredValues): Promise<StoredValues> {
  if (Object.keys(values).some((key) => key.startsWith('settings:'))) {
    return {};
  }

  const flat = readLegacyStorage();

  if (!flat) {
    return {};
  }

  const upgraded = fromLegacy(flat);

  try {
    await importBackgrounds(customBackgrounds(flat));
  } catch (error) {
    console.error('Failed to move custom backgrounds to IndexedDB:', error);
  }

  return isExtension
    ? { ...upgraded, [UPGRADED_AT]: Date.now() }
    : { ...upgraded, ...Object.fromEntries(Object.keys(flat).map((key) => [key, undefined])) };
}

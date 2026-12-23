import { normalizeLanguage } from '@/lib/i18n';
import { read, schema, type Settings } from '@/lib/settings';
import type { StoredValues } from '@/lib/storage/backend';

import { importBackgrounds } from '@/features/background/api/custom-background-db';
import type { MarketplaceItem } from '@/features/marketplace/types';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { embedSettings, widgetSettings, type WidgetItem } from '@/features/widgets/settings';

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
  copyButton: 'quote.buttons.copy',
  refresh: 'navbar.refresh',
  view: 'navbar.maximise',
  quoteShareButton: 'quote.buttons.share',
  favouriteQuoteEnabled: 'quote.buttons.favourite',
  date: 'date.enabled',
  timeType: 'time.type',
  dateFormat: 'date.shortFormat',
  shortFormat: 'date.shortSeparator',
  toastDisplayTime: 'app.toastDuration',
  theme: 'app.theme',
  timeformat: 'time.format',
  experimental: 'experimental.enabled',
  debugtimeout: 'experimental.debugTimeout',
  debug: 'experimental.debug',
  quicklinksenabled: 'quicklinks.enabled',
  weatherEnabled: 'weather.enabled',
  tempformat: 'weather.tempFormat',
  authorImg: 'quote.authorImage',
  authorLink: 'quote.authorLink',
  bgtransition: 'background.transition',
  backgroundVideoLoop: 'background.videoLoop',
  backgroundVideoMute: 'background.videoMute',
  quicklinkstooltip: 'quicklinks.tooltip',
  notesEnabled: 'navbar.notes.enabled',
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
  todoEnabled: 'navbar.todo.enabled',
  notes: 'navbar.notes.text',
  notesPinned: 'navbar.notes.pinned',
  todo: 'navbar.todo.items',
  todoPinned: 'navbar.todo.pinned',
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

const parse = <T>(raw: string | undefined, fallback: T): T => {
  if (raw === undefined) {
    return fallback;
  }

  try {
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
};

function decode(fallback: unknown, raw: string): unknown {
  if (typeof fallback === 'boolean') {
    return raw === 'true';
  }

  if (typeof fallback === 'number') {
    const value = Number(raw);

    return Number.isNaN(value) ? fallback : value;
  }

  if (typeof fallback === 'string') {
    return raw;
  }

  return parse(raw, fallback);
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

function upgradeQuickLinks(flat: Flat): QuickLink[] {
  const links = parse<QuickLink[]>(flat.quicklinks, []);

  if (flat.quicklinks_version === '2.0') {
    return links;
  }

  const now = Date.now();

  return links.map((item, index) => ({
    ...item,
    iconType: item.icon ? 'custom_url' : 'auto',
    iconData: null,
    iconFallbacks: [],
    groupId: null,
    order: index,
    bookmarkId: null,
    bookmarkSource: null,
    lastSynced: null,
    syncEnabled: true,
    customColor: null,
    hideLabel: false,
    createdAt: now,
    updatedAt: now,
    accessCount: 0,
    lastAccessed: null,
  }));
}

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
  const order = parse<string[]>(flat.order, []);
  const embeds = parse<LegacyEmbed[]>(flat.customWidgets, []);

  const rank = ({ id }: WidgetItem) => {
    const index = order.indexOf(id);

    return index === -1 ? order.length : index;
  };

  return [
    ...widgetSettings.items.toSorted((a, b) => rank(a) - rank(b)),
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
    return parsed;
  }

  return [{ quote: raw, author: flat.customQuoteAuthor ?? '' }];
}

export function legacySettings(flat: Flat): Settings {
  const settings: Record<string, unknown> = {};

  for (const [key, path] of Object.entries(SETTING_KEYS)) {
    const raw = flat[key];

    if (raw !== undefined) {
      assign(settings, path, decode(read(schema, path), raw));
    }
  }

  const config = parse<Record<string, unknown>>(flat.quicklinks_config, {});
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
    assign(settings, 'quicklinks.links', upgradeQuickLinks(flat));
  }

  if (flat.quicklinks_groups !== undefined) {
    assign(settings, 'quicklinks.groups', parse(flat.quicklinks_groups, []));
  }

  if (flat.order !== undefined || flat.customWidgets !== undefined) {
    assign(settings, 'widgets.items', upgradeWidgets(flat));
  }

  if (flat.customQuote !== undefined) {
    assign(settings, 'quote.custom', customQuotes(flat));
  }

  if (flat.language) {
    assign(settings, 'app.language', normalizeLanguage(flat.language));
  }

  if (flat.textBorder) {
    assign(settings, 'app.textShadow', TEXT_SHADOWS[flat.textBorder] ?? flat.textBorder);
  }

  if (flat.refreshOption) {
    assign(settings, 'navbar.refreshOption', flat.refreshOption);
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
    const location = parse<unknown>(flat.location, flat.location);

    assign(
      settings,
      'weather.location',
      typeof location === 'string' ? { name: location } : location,
    );
  }

  return settings as Settings;
}

const packSettings = (flat: Flat) => {
  return Object.fromEntries(
    Object.keys(flat)
      .filter((key) => key.startsWith('photopack_settings_'))
      .map((key) => [key.slice('photopack_settings_'.length), parse(flat[key], {})]),
  );
};

function presetBackup(flat: Flat) {
  const backup = parse<{ name: string; value: string | null }[] | null>(flat.backup_settings, null);

  if (!Array.isArray(backup)) {
    return null;
  }

  return legacySettings(
    Object.fromEntries(
      backup.filter((entry) => entry.value !== null).map((entry) => [entry.name, entry.value!]),
    ),
  );
}

function favouriteQuote(raw: string | undefined) {
  if (!raw) {
    return null;
  }

  const [quote, author = ''] = raw.split(' - ');

  return { quote, author, realAuthor: author || null, needsAuthorData: Boolean(author) };
}

export function fromLegacy(flat: Flat): StoredValues {
  const settings = legacySettings(flat);
  const installed = parse<MarketplaceItem[]>(flat.installed, []);
  const values: StoredValues = Object.fromEntries(
    Object.entries(settings).map(([section, value]) => [`settings:${section}`, value]),
  );

  Object.assign(values, {
    'library:installed': installed,
    'library:enabled': parse(flat.enabledPacks, {}),
    'library:packSettings': packSettings(flat),
    'library:presetBackup': presetBackup(flat),
    'stats:data': parse(flat.statsData, {}),
    'stats:progress': parse(flat.statsProgress, {}),
    'stats:achievements': parse(flat.achievements, []),
    'stats:achievementTimestamps': parse(flat.achievementTimestamps, {}),
    'state:app': {
      showWelcome: flat.showWelcome !== 'false',
      defaultPacksPending: true,
      sidebarCollapsed: flat.sidebarCollapsed === 'true',
      librarySort: flat.sortAddons || 'newest',
      libraryView: flat.addonsViewType === 'list' ? 'list' : 'grid',
    },
    'state:background:favourite': parse(
      flat.favourite?.replace('src/assets/offline-images/', 'offline-images/'),
      null,
    ),
    'state:quote:favourite': favouriteQuote(flat.favouriteQuote),
  });

  return values;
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

function readLegacyStorage(): Flat | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }

  const keys = Object.keys(localStorage).filter(isLegacyKey);

  if (!keys.some((key) => key in SETTING_KEYS || MARKERS.has(key))) {
    return null;
  }

  return Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key) ?? '']));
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
    await importBackgrounds(parse<string[]>(flat.customBackground, []).filter(Boolean));
  } catch (error) {
    console.error('Failed to move custom backgrounds to IndexedDB:', error);
  }

  for (const key of Object.keys(flat)) {
    localStorage.removeItem(key);
  }

  return upgraded;
}

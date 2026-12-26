import { normalizeLanguage } from '@/lib/i18n';
import { read, schema, type Settings } from '@/lib/settings';
import { FORMER_SETTINGS, withCurrentSettings } from '@/lib/settings/upgrades/former';
import { assign, decode, frequencyOf } from '@/lib/settings/upgrades/legacy/decode';
import { RENAMED_FREQUENCIES, SETTING_KEYS, type Flat } from '@/lib/settings/upgrades/legacy/keys';
import { parse, parseList, parseRecord } from '@/lib/settings/upgrades/legacy/parse';
import { upgradeWidgets } from '@/lib/settings/upgrades/legacy/widgets';
import type { Navbar } from '@/lib/settings/upgrades/navbar';

import { upgradeLinks } from '@/features/quicklinks/api/links/upgrade-links';
import type { QuickLink } from '@/features/quicklinks/api/types';

const WEATHER_TYPES = ['basic', 'standard', 'expanded', 'custom'] as const;
const TEXT_SHADOWS: Record<string, string> = { true: 'old', false: 'none' };

const NOT_CHOSEN_ENGINES = ['duckduckgo', 'ask'];

const LANGUAGES: Record<string, string> = { pt_PT: 'pt' };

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
      assign(settings, path, decode(read(schema, path) ?? read(FORMER_SETTINGS, path), raw));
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
    groupingEnabled: 'quicklinks.grouped',
    bookmarkSyncEnabled: 'quicklinks.syncBookmarks',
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

  if (flat.searchEngine && !NOT_CHOSEN_ENGINES.includes(flat.searchEngine)) {
    assign(settings, 'search.engine', flat.searchEngine);
  }

  if (flat.customSearchEngine) {
    assign(settings, 'search.customUrl', `${flat.customSearchEngine}?q=%s`);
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

  return withCurrentSettings(settings) as ReturnType<typeof legacySettings>;
}

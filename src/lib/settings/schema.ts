import type { StatsProgress } from '@/features/stats/api/progress';

type Codec<T> = { kind: 'boolean' | 'number' | 'string' | 'json'; fallback: T };

const bool = (fallback: boolean): Codec<boolean> => ({ kind: 'boolean', fallback });
const num = (fallback: number): Codec<number> => ({ kind: 'number', fallback });
const str = (fallback: string): Codec<string> => ({ kind: 'string', fallback });
const json = <T>(fallback: T): Codec<T> => ({ kind: 'json', fallback });

export type StatsData = {
  'tabs-opened'?: number;
  [type: string]: Record<string, number> | number | undefined;
};

export const schema = {
  time: bool(true),
  greeting: bool(true),
  background: bool(true),
  quote: bool(true),
  searchBar: bool(true),
  blur: num(0),
  brightness: num(90),
  zero: bool(true),
  events: bool(true),
  customBackground: str(''),
  greetingName: str(''),
  defaultGreetingMessage: bool(true),
  backgroundAPI: str('mue'),
  copyButton: bool(false),
  installed: json<unknown[]>([]),
  searchEngine: str('duckduckgo'),
  refresh: bool(true),
  view: bool(true),
  favouriteEnabled: bool(true),
  quoteShareButton: bool(false),
  favouriteQuoteEnabled: bool(false),
  showWelcome: bool(true),
  date: bool(false),
  timeType: str('digital'),
  dateFormat: str('DMY'),
  shortFormat: str('dots'),
  toastDisplayTime: num(2500),
  fontstyle: str('normal'),
  fontweight: num(400),
  order: json(['greeting', 'time', 'quicklinks', 'quote', 'date', 'message']),
  theme: str('auto'),
  backgroundType: str('photo_pack'),
  timeformat: str('twentyfourhour'),
  experimental: bool(false),
  debugtimeout: num(0),
  quicklinks: json<unknown[]>([]),
  quicklinksenabled: bool(false),
  weatherEnabled: bool(false),
  weatherType: num(2),
  tempformat: str('celsius'),
  authorImg: bool(true),
  authorLink: bool(true),
  bgtransition: bool(true),
  backgroundVideoLoop: bool(true),
  backgroundVideoMute: bool(true),
  quicklinkstooltip: bool(true),
  notesEnabled: bool(true),
  showlocation: bool(true),
  minuteHand: bool(true),
  hourHand: bool(true),
  datezero: bool(true),
  autocompleteProvider: str('google'),
  quoteType: str('quote_pack'),
  backgroundFrequency: str('refresh'),
  quoteFrequency: str('refresh'),
  backgroundFilter: str('none'),
  apiQuality: str('high'),
  photoInformation: bool(true),
  backgroundFilterAmount: num(0),
  stats: bool(false),
  statsData: json<StatsData>({}),
  statsProgress: json<Partial<StatsProgress>>({}),
  achievements: json<string[]>([]),
  language: str('en-GB'),
  achievementTimestamps: json<Record<string, number>>({}),
  localeFormatting: bool(true),
  offlineMode: bool(false),
  animations: bool(true),
  textBorder: str('new'),
  widgetStyle: str('new'),
  backgroundExclude: json<unknown[]>([]),
  photoMap: bool(true),
  appsEnabled: bool(false),
  applinks: json<unknown[]>([]),
  customEvents: json([
    { id: 'widgets.greeting.christmas', name: 'Merry Christmas', month: 12, date: 25 },
    { id: 'widgets.greeting.newyear', name: 'Happy New Year', month: 1, date: 1 },
    { id: 'widgets.greeting.halloween', name: 'Happy Halloween', month: 10, date: 31 },
  ]),
  authorDetails: bool(true),
  marketplaceDDGProxy: bool(false),
  message: bool(false),
  messages: json<string[]>([]),
  zoomMessage: num(100),
  voiceSearch: bool(false),
  searchFocus: bool(false),
  zoomGreeting: num(100),
  timezone: str('auto'),
  birthdayenabled: bool(false),
  birthday: str(''),
  birthdayage: bool(false),
  seconds: bool(false),
  zoomClock: num(100),
  roundClock: bool(false),
  minuteMarks: bool(false),
  hourMarks: bool(false),
  secondHand: bool(false),
  hourColour: str('#ffffff'),
  minuteColour: str('#ffffff'),
  secondColour: str('#ffffff'),
  weeknumber: bool(false),
  dateType: str('long'),
  datenth: bool(false),
  dayofweek: bool(false),
  longFormat: str('DMY'),
  zoomDate: num(100),
  location: str(''),
  zoomWeather: num(100),
  cloudiness: bool(false),
  windspeed: bool(false),
  atmosphericpressure: bool(false),
  weatherdescription: bool(false),
  visibility: bool(false),
  humidity: bool(false),
  refreshOption: str(''),
  zoomNavbar: num(100),
  navbarHover: bool(false),
  todoEnabled: bool(false),
  notes: str(''),
  notesPinned: bool(false),
  todo: json<{ value: string; done: boolean }[]>([]),
  todoPinned: bool(false),
  appsPinned: bool(false),
  quicklinksnewtab: bool(false),
  quickLinksStyle: str('card'),
  zoomQuicklinks: num(100),
  quicklinks_config: json<Record<string, unknown>>({}),
  quicklinks_groups: json<unknown[]>([]),
  zoomQuote: num(100),
  favouriteQuote: str(''),
  enabledPacks: json<Record<string, boolean>>({}),
  favourite: str(''),
  mapCrosshair: bool(false),
};

export type SettingKey = keyof typeof schema;
export type SettingValue<K extends SettingKey> = (typeof schema)[K]['fallback'];

export function decode<K extends SettingKey>(key: K, raw: string | undefined): SettingValue<K> {
  const { kind, fallback } = schema[key] as Codec<SettingValue<K>>;
  if (raw === undefined || raw === null) return fallback;
  switch (kind) {
    case 'boolean':
      return (raw === 'true') as SettingValue<K>;
    case 'number': {
      const value = Number(raw);
      return (Number.isNaN(value) ? fallback : value) as SettingValue<K>;
    }
    case 'json':
      try {
        return JSON.parse(raw) ?? fallback;
      } catch {
        return fallback;
      }
    default:
      return raw as SettingValue<K>;
  }
}

export function encode<K extends SettingKey>(key: K, value: SettingValue<K>): string {
  return schema[key].kind === 'json' ? JSON.stringify(value) : String(value);
}

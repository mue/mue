export const keybindSettings = {
  enabled: true,
  quickLinks: true,
  search: '/',
  todo: 'T',
  notes: 'N',
  pomodoro: 'P',
  newBackground: 'B',
  previousBackground: 'Shift+B',
  favouriteBackground: 'F',
  photoInformation: 'I',
  maximise: 'M',
  newQuote: 'Q',
  copyQuote: 'C',
  favouriteQuote: 'Shift+F',
  settings: 'S',
  editLayout: 'E',
  help: '?',
};

export type KeybindAction = Exclude<keyof typeof keybindSettings, 'enabled' | 'quickLinks'>;

export const KEYBIND_GROUPS = [
  { title: 'widgets.settings.title', actions: ['search', 'todo', 'notes', 'pomodoro'] },
  {
    title: 'background.settings.title',
    actions: [
      'newBackground',
      'previousBackground',
      'favouriteBackground',
      'photoInformation',
      'maximise',
    ],
  },
  { title: 'quote.settings.title', actions: ['newQuote', 'copyQuote', 'favouriteQuote'] },
  { title: 'app.name', actions: ['settings', 'editLayout', 'help'] },
] as const satisfies { title: string; actions: KeybindAction[] }[];

export const KEYBIND_ACTIONS: KeybindAction[] = KEYBIND_GROUPS.flatMap(({ actions }) => [
  ...actions,
]);

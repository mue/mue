import { lazyPage } from '@/lib/lazy-page';

export const BackgroundOptions = lazyPage(() =>
  import('@/features/background/options/background-options').then((m) => m.BackgroundOptions),
);

export const Stats = lazyPage(() =>
  import('@/features/stats/options/stats-options').then((m) => m.Stats),
);

export const About = lazyPage(() =>
  import('@/features/settings/sections/about').then((m) => m.About),
);

export const GeneralOptions = lazyPage(() =>
  import('@/features/settings/sections/general').then((m) => m.GeneralOptions),
);

export const AppearanceOptions = lazyPage(() =>
  import('@/features/settings/sections/appearance').then((m) => m.AppearanceOptions),
);

export const Themes = lazyPage(() =>
  import('@/features/settings/sections/themes').then((m) => m.Themes),
);

export const Changelog = lazyPage(() =>
  import('@/features/settings/sections/changelog').then((m) => m.Changelog),
);

export const KeybindOptions = lazyPage(() =>
  import('@/features/settings/sections/keybinds').then((m) => m.KeybindOptions),
);

export const LanguageOptions = lazyPage(() =>
  import('@/features/settings/sections/language').then((m) => m.LanguageOptions),
);

export const WidgetsSection = lazyPage(() =>
  import('@/features/widgets/options/widgets-section').then((m) => m.WidgetsSection),
);

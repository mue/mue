import { lazyPage } from '@/lib/lazy-page';

export const NavbarOptions = lazyPage(() =>
  import('@/features/navbar/options/navbar-options').then((m) => m.NavbarOptions),
);

export const BackgroundOptions = lazyPage(() =>
  import('@/features/background/options/background-options').then((m) => m.BackgroundOptions),
);

export const Stats = lazyPage(() =>
  import('@/features/stats/options/stats-options').then((m) => m.Stats),
);

export const About = lazyPage(() =>
  import('@/features/settings/sections/about').then((m) => m.About),
);

export const AdvancedOptions = lazyPage(() =>
  import('@/features/settings/sections/advanced').then((m) => m.AdvancedOptions),
);

export const AppearanceOptions = lazyPage(() =>
  import('@/features/settings/sections/appearance').then((m) => m.AppearanceOptions),
);

export const Changelog = lazyPage(() =>
  import('@/features/settings/sections/changelog').then((m) => m.Changelog),
);

export const ExperimentalOptions = lazyPage(() =>
  import('@/features/settings/sections/experimental').then((m) => m.ExperimentalOptions),
);

export const LanguageOptions = lazyPage(() =>
  import('@/features/settings/sections/language').then((m) => m.LanguageOptions),
);

export const WidgetsSection = lazyPage(() =>
  import('@/features/widgets/options/widgets-section').then((m) => m.WidgetsSection),
);

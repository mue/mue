import type { Sharing } from '@mue/widget-kit/setup';
import type { LucideIcon } from 'lucide-react';

import type { Translate, TranslationKey } from '@/lib/i18n';

import type { Position } from '@/features/widgets/settings';

export const WIDGET_CATEGORIES = ['time_weather', 'text', 'search_links', 'custom'] as const;

type Values = Record<string, unknown>;

type Choice = {
  icon: LucideIcon;
  title: TranslationKey;
  about?: TranslationKey;
  category: (typeof WIDGET_CATEGORIES)[number];
};

type Variant = Choice & { place: Position; settings: Values };

export type Definition = Choice & {
  kind?: 'card' | 'button';
  place?: Position;
  size?: { width: number; height: number };
  resizableWidth?: boolean;
  resizableHeight?: boolean;
  boxed?: boolean | ((settings: Values) => boolean);
  needsInternet?: boolean;
  needsRecipe?: boolean;
  defaults: Values;
  sharing: Record<string, Sharing>;
  choices?: Record<string, readonly string[]>;
  ranges?: Record<string, readonly [number, number]>;
  lists?: Values;
  links?: readonly string[];
  variants?: Record<string, Variant>;
  nameOf?: (settings: Values) => unknown;
  sample?: (t: Translate) => Values;
  titleOf?: (settings: Values) => TranslationKey;
  complete?: (settings: Values) => Values;
  startsEmpty?: (settings: Values) => boolean;
};

export const defineWidget = <const T extends Definition>(definition: T) => definition;

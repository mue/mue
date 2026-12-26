import {
  withDefaults,
  type GroupMember,
  type Setup,
  type SetupWidget,
} from '@mue/widget-kit/setup';

import { schema } from '@/lib/settings/schema';
import { currentSettings } from '@/lib/settings/upgrades/former';

import { separateInfo } from '@/features/setups/api/format/quote-info';
import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';

type Values = Record<string, unknown>;

const ZOOM = [10, 400] as const;
const LARGEST = { width: 1000, height: 800 };
const LARGEST_EMBED = { width: 800, height: 600 };
const LONGEST_NAME = 100;

export const typeOf = ({ type }: GroupMember) => type as WidgetType;

const clip = (value: unknown) => {
  return typeof value === 'string' ? value.slice(0, LONGEST_NAME).toWellFormed() : value;
};

export function completeSettings(widget: GroupMember): Values {
  const type = typeOf(widget);
  const { complete, ranges } = WIDGETS[type];
  const settings = withDefaults(schema[type] as Values, widget.settings);

  for (const [key, [min, max]] of Object.entries({ zoom: ZOOM, ...ranges })) {
    if (typeof settings[key] === 'number') {
      settings[key] = Math.min(max, Math.max(min, Math.round(settings[key])));
    }
  }

  if ('name' in settings) {
    settings.name = clip(settings.name);
  }

  return complete?.(settings) ?? settings;
}

const lostEntries = (given: unknown, kept: unknown) => {
  return Array.isArray(given) && Array.isArray(kept) && kept.length < given.length;
};

const isEmptied = (given: unknown, kept: unknown) => {
  return lostEntries(given, kept) && (kept as unknown[]).length === 0;
};

export type Cleaned<T> = { value: T; lost: boolean };

function cleanMember<T extends GroupMember>(widget: T): Cleaned<T> | null {
  const { settings: given = {}, width, height } = widget;
  const complete = completeSettings(widget);

  if (widget.type === 'embed' && given.url && !complete.url) {
    return null;
  }

  const settings = Object.fromEntries(
    Object.keys(given)
      .filter((key) => !isEmptied(given[key], complete[key]))
      .map((key) => [key, key in complete ? complete[key] : given[key]]),
  );
  const most = widget.type === 'embed' ? LARGEST_EMBED : LARGEST;

  const value = {
    ...widget,
    ...(width && { width: Math.min(width, most.width) }),
    ...(height && { height: Math.min(height, most.height) }),
    ...(widget.settings && { settings }),
  };

  return { value, lost: Object.keys(given).some((key) => lostEntries(given[key], complete[key])) };
}

function cleanAll<T extends GroupMember>(widgets: T[]): Cleaned<T[]> {
  const cleaned = widgets.map((widget) => cleanMember(widget));
  const kept = cleaned.filter((widget) => widget !== null);

  return {
    value: kept.map(({ value }) => value),
    lost: kept.length < cleaned.length || kept.some(({ lost }) => lost),
  };
}

const isStuck = ({ type, place }: SetupWidget) => {
  return type === 'settingsButton' && !Array.isArray(place);
};

const withCurrent = <T extends GroupMember>(widget: T): T => {
  return widget.settings
    ? { ...widget, settings: currentSettings(widget.type, widget.settings) }
    : widget;
};

export function cleanWidgets(given: SetupWidget[], legacy = false): Cleaned<SetupWidget[]> {
  const current = given.map((widget) => ({
    ...withCurrent(widget),
    ...(widget.items && { items: widget.items.map(withCurrent) }),
  }));

  const widgets = separateInfo(current, legacy);
  const { value, lost } = cleanAll(widgets.filter((widget) => !isStuck(widget)));

  const groups = value.map((widget) => {
    const members = widget.items?.filter(({ type }) => type !== 'settingsButton');

    return members ? cleanAll(members) : null;
  });

  return {
    value: value.map((widget, index) => {
      const members = groups[index];

      return members ? { ...widget, items: members.value } : widget;
    }),
    lost: lost || groups.some((group) => group?.lost),
  };
}

export function cleanSetup(setup: Setup): Cleaned<Setup> {
  if (!setup.widgets) {
    return { value: setup, lost: false };
  }

  const { value, lost } = cleanWidgets(setup.widgets, setup.look?.widgetStyle === 'legacy');

  return { value: { ...setup, widgets: value }, lost };
}

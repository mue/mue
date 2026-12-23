import { Suspense, lazy, type ComponentType } from 'react';

import { WidgetScope } from '@/lib/settings';

import type { SectionProps } from '@/features/settings/settings';
import { SettingsLoader } from '@/features/settings/settings-loader';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

const components: Record<WidgetType, ComponentType<SectionProps>> = {
  greeting: lazy(() =>
    import('@/features/greeting/options/greeting-options').then((m) => ({
      default: m.GreetingOptions,
    })),
  ),
  time: lazy(() =>
    import('@/features/time/options/time-options').then((m) => ({ default: m.TimeOptions })),
  ),
  date: lazy(() =>
    import('@/features/time/options/date-options').then((m) => ({ default: m.DateOptions })),
  ),
  quicklinks: lazy(() =>
    import('@/features/quicklinks/options/quicklinks-options').then((m) => ({
      default: m.QuickLinksOptions,
    })),
  ),
  quote: lazy(() =>
    import('@/features/quote/options/quote-options').then((m) => ({ default: m.QuoteOptions })),
  ),
  message: lazy(() =>
    import('@/features/message/options/message-options').then((m) => ({
      default: m.MessageOptions,
    })),
  ),
  search: lazy(() =>
    import('@/features/search/options/search-options').then((m) => ({ default: m.SearchOptions })),
  ),
  weather: lazy(() =>
    import('@/features/weather/options/weather-options').then((m) => ({
      default: m.WeatherOptions,
    })),
  ),
  group: lazy(() =>
    import('@/features/widgets/options/group-options').then((m) => ({ default: m.GroupOptions })),
  ),
  embed: lazy(() =>
    import('@/features/widgets/options/embed-options').then((m) => ({ default: m.EmbedOptions })),
  ),
};

type Props = {
  item: WidgetItem;
  subSection: string | null;
  onSubSectionChange: (subSection: string | null) => void;
};

export function WidgetOptions({ item, subSection, onSubSectionChange }: Props) {
  const Options = components[item.type];

  return (
    <WidgetScope value={item.id}>
      <Suspense fallback={<SettingsLoader />}>
        <Options
          key={item.id}
          currentSubSection={subSection}
          onSubSectionChange={onSubSectionChange}
          sectionName={item.type}
        />
      </Suspense>
    </WidgetScope>
  );
}

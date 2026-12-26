import type { ComponentType } from 'react';

import { WidgetScope } from '@/lib/settings';

import type { SectionProps } from '@/features/settings/settings';
import { VIEWS } from '@/features/widgets/registry/views';
import type { WidgetItem } from '@/features/widgets/settings';

export const widgetPages = Object.values(VIEWS).flatMap(({ options, quick }) => [options, quick]);

type Props = {
  item: WidgetItem;
  subSection: string | null;
  onSubSectionChange: (subSection: string | null) => void;
};

export function WidgetOptions({ item, subSection, onSubSectionChange }: Props) {
  const Options: ComponentType<SectionProps> = VIEWS[item.type].options;

  return (
    <WidgetScope value={item.id}>
      <Options
        key={item.id}
        currentSubSection={subSection}
        onSubSectionChange={onSubSectionChange}
        sectionName={item.type}
      />
    </WidgetScope>
  );
}

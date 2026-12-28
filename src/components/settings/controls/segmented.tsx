import { Segmented as SegmentedButtons } from '@mue/ui/segmented';
import type { ComponentProps } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';

type Props = Omit<ControlProps<string>, 'disabled'> &
  Pick<ComponentProps<typeof SegmentedButtons>, 'label' | 'options'>;

export function Segmented({ label, options, ...control }: Props) {
  const [value, select] = useChoice(control);

  return <SegmentedButtons label={label} value={value} options={options} onChange={select} />;
}

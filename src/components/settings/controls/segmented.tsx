import { Segmented as SegmentedButtons } from '@mue/ui/segmented';
import { useEffect, useRef, type ComponentProps } from 'react';

import { useChoice } from '@/components/settings/controls/choice';
import type { ControlProps } from '@/components/settings/controls/control';

function arrange(frame: HTMLElement) {
  const options = [...frame.querySelectorAll('label')];

  frame.removeAttribute('data-wrapped');

  const wraps = options.some(({ offsetTop }) => offsetTop !== options[0]?.offsetTop);

  frame.toggleAttribute('data-wrapped', wraps && options.length % 2 === 0);
}

export function EvenSegmented<T extends string>(props: ComponentProps<typeof SegmentedButtons<T>>) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = frame.current!;
    const observer = new ResizeObserver(() => arrange(element));

    observer.observe(element);
    element.querySelectorAll('label').forEach((option) => observer.observe(option));

    return () => observer.disconnect();
  }, [props.options.length]);

  return (
    <div ref={frame} className="flex max-w-full data-wrapped:*:grid data-wrapped:*:grid-cols-2">
      <SegmentedButtons {...props} />
    </div>
  );
}

type Props = Omit<ControlProps<string>, 'disabled'> &
  Pick<ComponentProps<typeof SegmentedButtons>, 'label' | 'options'>;

export function Segmented({ label, options, ...control }: Props) {
  const [value, select] = useChoice(control);

  return <EvenSegmented label={label} value={value} options={options} onChange={select} />;
}

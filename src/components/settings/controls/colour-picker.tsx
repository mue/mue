import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { Popover } from 'radix-ui';

import { ColourPanel } from '@/components/settings/controls/colour/colour-panel';
import {
  useControlValue,
  useWriteControl,
  type ControlProps,
} from '@/components/settings/controls/control';
import { menuChevron, menuContent, menuField } from '@/components/settings/controls/menu-classes';

type Props = { name: ControlProps<string>['name']; label: string; unset?: string };

export function ColourPicker({ name, label, unset = '#ffffff' }: Props) {
  const value = useControlValue<string>(name) || unset;
  const writeControl = useWriteControl();

  return (
    <Popover.Root>
      <Popover.Trigger aria-label={`${label}: ${value}`} className={menuField}>
        <span
          className="size-5 shrink-0 rounded-full ring-1 ring-foreground/25"
          style={{ backgroundColor: value }}
        />
        <span dir="ltr" className="tabular-nums uppercase">
          {value}
        </span>
        <ChevronDownIcon className={menuChevron} />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          aria-label={label}
          className={cn(
            menuContent,
            'max-h-(--radix-popover-content-available-height) w-[248px] overflow-y-auto bg-card p-3',
          )}
        >
          <ColourPanel value={value} label={label} onChange={(next) => writeControl(name, next)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

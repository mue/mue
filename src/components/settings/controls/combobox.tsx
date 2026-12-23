import { Command } from 'cmdk';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

import {
  menuChevron,
  menuContent,
  menuField,
  menuOption,
} from '@/components/settings/controls/menu-classes';
import { useT } from '@/lib/i18n';

type Props = {
  label?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selected?: string;
  text?: ReactNode;
  field?: (trigger: ReactNode) => ReactNode;
  children: ReactNode;
};

export function Combobox({
  label,
  open,
  onOpenChange,
  query,
  onQueryChange,
  selected,
  text,
  field,
  children,
}: Props) {
  const t = useT();
  const search = t('search.widget.label');

  const trigger = (
    <Popover.Trigger
      aria-label={label}
      className={cn(
        menuField,
        'mt-0!',
        field && 'min-h-0 w-auto min-w-8 flex-1 rounded-[8px] border-0 bg-transparent px-0',
      )}
    >
      <span className="flex-1 truncate">{text}</span>
      <ChevronDownIcon className={menuChevron} />
    </Popover.Trigger>
  );

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          onQueryChange('');
        }

        onOpenChange(next);
      }}
    >
      {field ? <Popover.Anchor asChild>{field(trigger)}</Popover.Anchor> : trigger}

      <Popover.Portal>
        <Popover.Content
          sideOffset={4}
          align="start"
          className={cn(menuContent, 'w-(--radix-popover-trigger-width)')}
        >
          <Command label={label} shouldFilter={false} defaultValue={selected}>
            <Command.Input
              value={query}
              onValueChange={onQueryChange}
              placeholder={search}
              className="box-border h-12 w-full border-0 border-b border-solid border-modal-active bg-transparent px-4 text-[0.875rem] text-glass-foreground outline-none [font-family:inherit] placeholder:text-glass-muted"
            />

            <Command.List className="max-h-[min(250px,calc(var(--radix-popover-content-available-height)-3rem))] overflow-x-hidden overflow-y-auto [scrollbar-width:thin]">
              {children}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ComboboxOption(props: ComponentProps<typeof Command.Item>) {
  return <Command.Item className={menuOption} {...props} />;
}

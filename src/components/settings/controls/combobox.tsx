import { Command } from 'cmdk';
import { cn } from 'cn';
import { ChevronDownIcon, SearchIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

import {
  menuChevron,
  menuContent,
  menuField,
  menuList,
  menuOption,
} from '@/components/settings/controls/menu-classes';
import { useT } from '@/lib/i18n';

type Props = {
  id?: string;
  'aria-describedby'?: string;
  label?: string;
  searchLabel?: string;
  align?: 'start' | 'end';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selected?: string;
  text?: ReactNode;
  font?: string;
  className?: string;
  field?: (trigger: ReactNode) => ReactNode;
  children: ReactNode;
};

export function Combobox({
  id,
  'aria-describedby': describedBy,
  label,
  searchLabel,
  align = 'end',
  open,
  onOpenChange,
  query,
  onQueryChange,
  selected,
  text,
  font,
  className,
  field,
  children,
}: Props) {
  const t = useT();
  const search = searchLabel ?? t('search.widget.label');

  const trigger = (
    <Popover.Trigger
      id={id}
      aria-describedby={describedBy}
      aria-label={label && typeof text === 'string' ? `${label}: ${text}` : label}
      className={cn(
        menuField,
        className,
        field && 'h-7 w-auto min-w-8 flex-1 bg-transparent px-0 hover:ring-transparent',
      )}
    >
      <span
        ref={
          font ? (label) => label?.style.setProperty('font-family', font, 'important') : undefined
        }
        className="flex-1 truncate"
      >
        {text}
      </span>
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
          align={align}
          className={cn(menuContent, 'w-(--radix-popover-trigger-width) min-w-[240px]')}
        >
          <Command label={label} shouldFilter={false} defaultValue={selected}>
            <div className="flex items-center gap-2 border-0 border-b border-solid border-border px-3.5">
              <SearchIcon aria-hidden className="shrink-0 text-[15px] text-muted-foreground" />

              <Command.Input
                value={query}
                onValueChange={onQueryChange}
                placeholder={search}
                className="h-10 min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] text-foreground outline-none [font-family:inherit] placeholder:text-muted-foreground!"
              />
            </div>

            <Command.List className={menuList}>{children}</Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ComboboxOption(props: ComponentProps<typeof Command.Item>) {
  return <Command.Item className={menuOption} {...props} />;
}

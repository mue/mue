import { useField } from '@mue/ui/field';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Select } from 'radix-ui';
import { useState } from 'react';

import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { defaultOf, useControl, type ControlProps } from '@/components/settings/controls/control';
import {
  menuCheck,
  menuChevron,
  menuContent,
  menuField,
  menuList,
  menuNote,
  menuOption,
} from '@/components/settings/controls/menu-classes';
import { useT } from '@/lib/i18n';

import { postEvent } from '@/features/stats/api/stats';

type Item = { value: string; text: string };

type Props = Omit<ControlProps<string>, 'name'> & {
  name?: ControlProps<string>['name'];
  value?: string;
  label?: string;
  items: (Item | null)[];
  default?: string;
  searchable?: boolean;
  fullWidth?: boolean;
};

export function Dropdown({
  name,
  label,
  items,
  onChange,
  disabled,
  searchable,
  fullWidth,
  ...props
}: Props) {
  const t = useT();
  const inField = useField();

  const options = items.filter((item) => item !== null);

  const [current, setCurrent] = useControl<string>(name, props.value ?? '');

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const fallback = props.default || (name ? defaultOf<string>(name) : options[0]?.value);
  const value = current || options[0]?.value;
  const index = options.findIndex((item) => item.value === value);
  const text = options[index]?.text ?? value;

  const choose = (next: string | undefined) => {
    if (next === undefined || next === t('app.loading')) {
      return;
    }

    postEvent('setting', `${name} from ${value} to ${next}`);
    setOpen(false);
    setCurrent(next);
    onChange?.(next);
  };

  const content = (item: Item) => {
    return (
      <>
        <span className="flex-1 truncate">{item.text}</span>

        {item.value && item.value === fallback && (
          <span className={menuNote}>{t('common.actions.default')}</span>
        )}

        <CheckIcon className={cn(menuCheck, item.value !== value && 'invisible')} />
      </>
    );
  };

  return (
    <div
      className={cn('max-w-full', fullWidth ? 'w-full' : 'min-w-[112px]', disabled && 'opacity-50')}
    >
      {searchable ? (
        <Combobox
          label={label || name}
          open={open}
          onOpenChange={setOpen}
          query={query}
          onQueryChange={setQuery}
          selected={value}
          text={text}
          className={fullWidth ? 'w-full' : 'w-full max-w-[220px]'}
        >
          {options
            .filter((item) => item.text.toLowerCase().includes(query.toLowerCase()))
            .map((item) => (
              <ComboboxOption
                key={item.value}
                value={item.value}
                onSelect={() => choose(item.value)}
              >
                {content(item)}
              </ComboboxOption>
            ))}
        </Combobox>
      ) : (
        <Select.Root
          value={String(index)}
          onValueChange={(next) => choose(options[Number(next)]?.value)}
          disabled={disabled}
        >
          <Select.Trigger asChild aria-label={label || name}>
            <div
              {...inField}
              tabIndex={disabled ? -1 : 0}
              className={cn(
                menuField,
                !fullWidth && 'max-w-[240px]',
                disabled && 'cursor-not-allowed hover:ring-transparent',
              )}
            >
              <span className="flex-1 truncate">{text}</span>
              <ChevronDownIcon className={menuChevron} />
            </div>
          </Select.Trigger>

          <Select.Portal>
            <Select.Content
              position="popper"
              align="end"
              sideOffset={4}
              className={cn(
                menuContent,
                'max-w-[min(360px,90vw)] min-w-[max(180px,var(--radix-select-trigger-width))]',
              )}
            >
              <Select.Viewport className={menuList}>
                {options.map((item, position) => (
                  <Select.Item
                    key={item.value}
                    value={String(position)}
                    textValue={item.text}
                    className={menuOption}
                  >
                    {content(item)}
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      )}
    </div>
  );
}

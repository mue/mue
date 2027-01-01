import { useField } from '@mue/ui/field';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Select } from 'radix-ui';
import { useState, type CSSProperties, type ReactNode } from 'react';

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
import { matchesText } from '@/utils/values/matches-text';

import { postEvent } from '@/features/stats/api/stats';

type Item = {
  value: string;
  text: string;
  note?: string;
  icon?: ReactNode;
  font?: string;
  alsoCalled?: string;
  preview?: CSSProperties;
};

const writtenIn = (font: string) => (label: HTMLElement | null) => {
  label?.style.setProperty('font-family', font, 'important');
};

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
  const font = options[index]?.font;

  const found = options.filter((item) => matchesText(query, item.text, item.note, item.alsoCalled));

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
    const isDefault = item.value !== '' && item.value === fallback;
    const note = item.note ?? (isDefault ? t('common.actions.default') : '');

    return (
      <>
        <span
          ref={item.font ? writtenIn(item.font) : undefined}
          style={item.preview}
          className={cn('flex-1 truncate', item.font && '-my-1 py-1 text-[16px] leading-normal')}
        >
          {item.text}
        </span>

        {note && (
          <span className={menuNote} title={item.icon ? note : undefined}>
            {item.icon}
            <span className={cn(item.icon && 'sr-only')}>{note}</span>
          </span>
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
          {...inField}
          label={label || name}
          open={open}
          onOpenChange={setOpen}
          query={query}
          onQueryChange={setQuery}
          selected={value}
          text={text}
          font={font}
          className={fullWidth ? 'w-full' : 'w-full max-w-[220px]'}
        >
          {found.map((item) => (
            <ComboboxOption key={item.value} value={item.value} onSelect={() => choose(item.value)}>
              {content(item)}
            </ComboboxOption>
          ))}

          {found.length === 0 && (
            <p role="status" className="m-0 px-2.5 py-2 text-[13px] text-muted-foreground">
              {t('marketplace.shelf.no_matches', { query: query.trim() })}
            </p>
          )}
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
              <span ref={font ? writtenIn(font) : undefined} className="flex-1 truncate">
                {text}
              </span>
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
              <Select.Viewport
                className={cn(menuList, '[scrollbar-width:auto]! [&::-webkit-scrollbar]:block!')}
              >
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

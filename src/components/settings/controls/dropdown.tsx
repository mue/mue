import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { Select } from 'radix-ui';
import { useState } from 'react';
import { toast } from 'sonner';

import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import {
  announce,
  defaultOf,
  fieldLabel,
  useControl,
  type ControlProps,
} from '@/components/settings/controls/control';
import {
  menuCheck,
  menuChevron,
  menuContent,
  menuField,
  menuOption,
} from '@/components/settings/controls/menu-classes';
import { ResetLink } from '@/components/settings/controls/reset-link';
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
  element,
  onChange,
  disabled,
  searchable,
  fullWidth,
  ...props
}: Props) {
  const t = useT();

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
    announce(element);
  };

  const content = (item: Item) => {
    return (
      <>
        <span className="flex-1 truncate">
          {item.text}

          {item.value === fallback && (
            <span className="text-glass-muted opacity-70"> ({t('common.actions.default')})</span>
          )}
        </span>

        {item.value === value && <CheckIcon className={menuCheck} />}
      </>
    );
  };

  return (
    <div
      className={cn(
        'relative flex flex-col gap-2 text-[1rem]',
        fullWidth ? 'w-full' : 'w-[300px]',
        disabled && 'pointer-events-none cursor-not-allowed opacity-50',
      )}
      onClick={(event) => event.stopPropagation()}
    >
      {label && (
        <div className="mb-2 flex items-center justify-between">
          <label className={fieldLabel}>{label}</label>

          <ResetLink
            onReset={() => {
              choose(fallback);
              toast(t('toasts.reset'));
            }}
          />
        </div>
      )}

      {searchable ? (
        <Combobox
          label={label || name}
          open={open}
          onOpenChange={setOpen}
          query={query}
          onQueryChange={setQuery}
          selected={value}
          text={text}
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
            <div tabIndex={disabled ? -1 : 0} className={menuField}>
              <span className="flex-1 truncate">{text}</span>
              <ChevronDownIcon className={menuChevron} />
            </div>
          </Select.Trigger>

          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={4}
              className={cn(
                menuContent,
                'max-h-[min(250px,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width)',
              )}
            >
              <Select.Viewport>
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

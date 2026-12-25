import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { menuField } from '@/components/settings/controls/menu-classes';
import { useT } from '@/lib/i18n';

type Option = { name: string; label?: string; count?: number };
type Props = {
  label?: string;
  options: Option[];
  value: string[];
  onChange?: (selected: string[]) => void;
};

export function ChipSelect({ label, options, value, onChange }: Props) {
  const t = useT();

  const [selected, setSelected] = useState(value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const labelOf = (name: string) => options.find((option) => option.name === name)?.label ?? name;

  const toggle = (option: string) => {
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option];

    setSelected(next);
    onChange?.(next);
  };

  return (
    <div className="relative w-full">
      <Combobox
        label={label}
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        text={
          selected.length === 0 && (
            <span className="text-muted-foreground">{t('settings.controls.select_options')}</span>
          )
        }
        field={(trigger) => (
          <div className={cn(menuField, 'h-auto min-h-9 flex-wrap gap-1.5 py-1')}>
            {selected.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={`${t('common.actions.remove')} ${labelOf(name)}`}
                onClick={() => toggle(name)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] border-0 bg-background px-2 py-1 text-[13px] text-foreground capitalize ring-1 ring-border [font-family:inherit] hover:opacity-80"
              >
                {labelOf(name)}
                <XIcon className="text-[0.75rem]! text-muted-foreground" />
              </button>
            ))}

            {trigger}
          </div>
        )}
      >
        {options
          .filter(({ name, label = name }) => label.toLowerCase().includes(query.toLowerCase()))
          .map(({ name, label = name, count }) => {
            const active = selected.includes(name);

            return (
              <ComboboxOption
                key={name}
                value={label}
                aria-checked={active}
                onSelect={() => toggle(name)}
              >
                <span
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 border-solid [&_svg]:text-[0.875rem]!',
                    active ? 'border-brand bg-brand text-primary-foreground' : 'border-input',
                  )}
                >
                  {active && <CheckIcon className={popStyles} />}
                </span>

                <span className="flex-1 first-letter:uppercase">
                  {label}
                  {count ? ` (${count})` : ''}
                </span>
              </ComboboxOption>
            );
          })}
      </Combobox>
    </div>
  );
}

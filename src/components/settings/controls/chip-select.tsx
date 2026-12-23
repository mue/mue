import { useState } from 'react';
import { MdCheck, MdClose } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from '@/lib/i18n';
import { Combobox, ComboboxOption } from '@/components/settings/controls/combobox';
import { menuField } from '@/components/settings/controls/menu-classes';
import { fieldLabel } from '@/components/settings/controls/control';

type Option = { name: string; count?: number };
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

  const toggle = (option: string) => {
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option];
    setSelected(next);
    onChange?.(next);
  };

  return (
    <div className="relative mt-2.5 flex w-[300px] flex-col gap-2">
      {label && <label className={fieldLabel}>{label}</label>}
      <Combobox
        label={label}
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        text={
          selected.length === 0 && (
            <span className="text-glass-muted">{t('settings.controls.select_options')}</span>
          )
        }
        field={(trigger) => (
          <div className={cn(menuField, 'flex-wrap gap-1.5 py-2')}>
            {selected.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={`${t('common.actions.remove')} ${name}`}
                onClick={() => toggle(name)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-modal-active px-2.5 py-1.5 text-[0.8125rem] text-glass-foreground capitalize [font-family:inherit] hover:opacity-80"
              >
                {name}
                <MdClose className="text-[0.75rem]! text-glass-muted" />
              </button>
            ))}
            {trigger}
          </div>
        )}
      >
        {options
          .filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()))
          .map(({ name, count }) => {
            const active = selected.includes(name);
            return (
              <ComboboxOption
                key={name}
                value={name}
                aria-checked={active}
                onSelect={() => toggle(name)}
              >
                <span
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 border-solid [&_svg]:text-[0.875rem]!',
                    active ? 'border-brand bg-brand text-white' : 'border-modal-active',
                  )}
                >
                  {active && <MdCheck />}
                </span>
                <span className="flex-1 first-letter:uppercase">
                  {name}
                  {count ? ` (${count})` : ''}
                </span>
              </ComboboxOption>
            );
          })}
      </Combobox>
    </div>
  );
}

export default ChipSelect;

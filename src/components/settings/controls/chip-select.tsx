import { useState } from 'react';
import { MdCheck, MdClose, MdExpandMore } from 'react-icons/md';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from 'cn';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import { fieldLabel } from '@/components/settings/controls/control';

type Option = { name: string; count?: number };
type Props = {
  label?: string;
  options: Option[];
  name?: string;
  onChange?: (selected: string[]) => void;
};

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function ChipSelect({ label, options, name = 'apiCategories', onChange }: Props) {
  const t = useT();
  const stored = useRawSetting(name);
  const selected = stored ? stored.split(',') : [];
  const [open, setOpen] = useState(false);

  const toggle = (option: string) => {
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option];
    setRawSetting(name, next.join(','));
    onChange?.(next);
  };

  return (
    <div className="relative mt-2.5 flex w-[300px] flex-col gap-2">
      {label && <label className={fieldLabel}>{label}</label>}
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <div
            role="button"
            tabIndex={0}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={label || name}
            className="flex min-h-14 cursor-pointer items-center justify-between rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none hover:border-glass-foreground focus-visible:ring-3 focus-visible:ring-brand"
          >
            <div className="min-w-0 flex-1 py-2">
              {selected.length === 0 ? (
                <span className="text-glass-muted">{t('modals.main.settings.select_options')}</span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selected.map((value) => (
                    <span
                      key={value}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-modal-active px-2.5 py-1.5 text-[0.8125rem] text-glass-foreground capitalize transition-all duration-150"
                    >
                      {capitalise(value)}
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={value}
                        onClick={(event) => {
                          event.stopPropagation();
                          toggle(value);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            event.stopPropagation();
                            toggle(value);
                          }
                        }}
                        className="flex size-4 cursor-pointer items-center justify-center rounded-full text-glass-muted transition-all duration-150 hover:bg-white/15 hover:text-glass-foreground [&_svg]:text-[0.75rem]!"
                      >
                        <MdClose />
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <MdExpandMore
              className={cn(
                'shrink-0 text-[1.5rem]! text-glass-muted transition-transform duration-200',
                open && 'rotate-180',
              )}
            />
          </div>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            role="listbox"
            aria-multiselectable
            sideOffset={4}
            align="start"
            onOpenAutoFocus={(event) => event.preventDefault()}
            className="z-9999 box-border max-h-[min(250px,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) overflow-y-auto rounded-[12px] border border-modal-active bg-background shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-[3px] [&::-webkit-scrollbar-thumb]:bg-modal-active [&::-webkit-scrollbar-thumb:hover]:bg-glass-foreground [&::-webkit-scrollbar-track]:bg-modal"
          >
            {options.map((option) => {
              const active = selected.includes(option.name);
              return (
                <button
                  key={option.name}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => toggle(option.name)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent px-4 py-3 text-left font-[inherit] text-[1rem] text-glass-foreground transition-all duration-150 outline-none hover:bg-modal-active hover:pl-5 focus-visible:bg-modal-active',
                    active && 'bg-modal',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 border-solid [&_svg]:text-[0.875rem]!',
                      active
                        ? 'border-brand bg-brand text-white'
                        : 'border-modal-active text-glass-foreground',
                    )}
                  >
                    {active && <MdCheck />}
                  </span>
                  <span className="flex-1">
                    {capitalise(option.name)}
                    {option.count ? ` (${option.count})` : ''}
                  </span>
                </button>
              );
            })}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

export default ChipSelect;

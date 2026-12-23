import { useRef, useState, type KeyboardEvent } from 'react';
import { MdCheck, MdClose, MdExpandMore } from 'react-icons/md';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import { ResetLink } from '@/components/settings/controls/reset-link';
import { announce, fieldLabel, type ControlProps } from '@/components/settings/controls/control';

type Item = { value: string; text: string } | null;

type Props = ControlProps<string> & {
  label?: string;
  items: Item[];
  default?: string;
  noSetting?: boolean;
  searchable?: boolean;
  fullWidth?: boolean;
};

const roundIcon =
  'shrink-0 cursor-pointer rounded-full p-1 text-glass-muted transition-all duration-200 hover:bg-modal-active hover:text-glass-foreground';

export function Dropdown({
  name,
  label,
  items,
  category,
  element,
  onChange,
  disabled,
  noSetting,
  searchable,
  fullWidth,
  ...props
}: Props) {
  const t = useT();
  const stored = useRawSetting(name);
  const [local, setLocal] = useState(stored);
  const options = items.filter((item): item is NonNullable<Item> => item !== null);
  const fallback = props.default || options[0]?.value;
  const value = (noSetting ? local : stored) || options[0]?.value;
  const selected = options.find((item) => item.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const container = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const choose = (next: string | undefined) => {
    if (next === undefined || next === t('modals.main.loading')) return;
    variables.stats.postEvent('setting', `${name} from ${value} to ${next}`);
    close();
    if (noSetting) setLocal(next);
    else setRawSetting(name, next);
    onChange?.(next);
    announce({ category, element });
  };

  const focusOption = (index: number) => {
    const buttons = menu.current?.querySelectorAll<HTMLButtonElement>('[role=option]');
    if (!buttons?.length) return;
    buttons[Math.max(0, Math.min(buttons.length - 1, index))]!.focus();
  };

  const controlKeys = (event: KeyboardEvent) => {
    if (disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) focusOption(0);
      else setOpen(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && !searchable) {
      event.preventDefault();
      if (open) close();
      else setOpen(true);
    } else if (event.key === 'Escape') {
      if (query) setQuery('');
      else close();
    }
  };

  const optionKeys = (event: KeyboardEvent, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusOption(index + (event.key === 'ArrowDown' ? 1 : -1));
    }
  };

  const visible =
    searchable && query
      ? options.filter((item) => item.text.toLowerCase().includes(query.toLowerCase()))
      : options;

  return (
    <div
      ref={container}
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
      <PopoverPrimitive.Root open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <PopoverPrimitive.Anchor asChild>
          <div
            role="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={label || name}
            tabIndex={disabled || searchable ? -1 : 0}
            onKeyDown={controlKeys}
            onClick={() => {
              if (disabled) return;
              if (searchable) {
                setOpen(true);
                search.current?.focus();
              } else if (open) close();
              else setOpen(true);
            }}
            className={cn(
              'flex h-14 cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none hover:border-glass-foreground focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand',
              searchable && (open || query) && 'cursor-text',
            )}
          >
            {searchable ? (
              <>
                <input
                  ref={search}
                  type="text"
                  value={query}
                  placeholder={selected?.text || value}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                  }}
                  onFocus={() => {
                    if (value !== fallback && !query) setQuery(selected?.text || value || '');
                  }}
                  className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[0.875rem] text-glass-foreground outline-none placeholder:text-glass-foreground placeholder:opacity-100"
                />
                {(query || value !== fallback) && (
                  <MdClose
                    className={cn(roundIcon, 'text-[1.25rem]!')}
                    onClick={(event) => {
                      event.stopPropagation();
                      setQuery('');
                      choose(fallback);
                      search.current?.focus();
                    }}
                  />
                )}
              </>
            ) : (
              <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                {selected?.text || value}
              </span>
            )}
            <MdExpandMore className={cn(roundIcon, '-m-1 text-[1.5rem]!', open && 'rotate-180')} />
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            ref={menu}
            role="listbox"
            sideOffset={4}
            align="start"
            avoidCollisions
            onOpenAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (container.current?.contains(event.target as Node)) event.preventDefault();
            }}
            className="z-9999 box-border max-h-[min(250px,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) overflow-x-hidden overflow-y-auto rounded-[12px] border border-modal-active bg-background text-[1rem] shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-[3px] [&::-webkit-scrollbar-thumb]:bg-modal-active [&::-webkit-scrollbar-thumb:hover]:bg-glass-foreground [&::-webkit-scrollbar-track]:bg-modal"
          >
            {visible.map((item, index) => {
              const active = item.value === value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => choose(item.value)}
                  onKeyDown={(event) => optionKeys(event, index)}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-4 py-3 text-left font-[inherit] text-[1rem] text-glass-foreground transition-all duration-150 outline-none hover:bg-modal-active hover:pl-5 focus-visible:border-l-2 focus-visible:border-solid focus-visible:border-brand focus-visible:bg-modal-active',
                    active && 'bg-modal font-medium',
                  )}
                >
                  <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                    {item.text}
                    {item.value === fallback && (
                      <span className="text-glass-muted opacity-70">
                        {' '}
                        ({t('modals.main.settings.buttons.default')})
                      </span>
                    )}
                  </span>
                  {active && (
                    <MdCheck className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-[0.875rem]! text-white" />
                  )}
                </button>
              );
            })}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

export default Dropdown;

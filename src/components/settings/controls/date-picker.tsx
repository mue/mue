import { useState } from 'react';
import { MdChevronLeft, MdChevronRight, MdExpandMore } from 'react-icons/md';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from 'cn';
import { useT } from '@/lib/i18n/translation-context';
import { useTranslation } from '@/lib/i18n/translation-context';

type Props = {
  value?: Date;
  onChange?: (date: Date) => void;
  hideYear?: boolean;
  className?: string;
};

const pad = (number: number) => String(number).padStart(2, '0');
const sunday = new Date(2023, 0, 1);

const navButton =
  'flex cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-1 text-glass-muted transition-all duration-200 hover:bg-modal-active hover:text-glass-foreground [&_svg]:text-[1.25rem]';

export function DatePicker({ value, onChange, hideYear, className }: Props) {
  const t = useT();
  const { language } = useTranslation();
  const locale = language.replace('_', '-');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => value ?? new Date());

  const label = value
    ? `${pad(value.getMonth() + 1)}/${pad(value.getDate())}${hideYear ? '' : `/${value.getFullYear()}`}`
    : t('modals.main.settings.select_date');
  const month = new Intl.DateTimeFormat(
    locale,
    hideYear ? { month: 'long' } : { month: 'long', year: 'numeric' },
  ).format(view);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const weekdays = Array.from({ length: 7 }, (_, day) =>
    weekday.format(new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + day)),
  );
  const blanks = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const today = new Date().toDateString();

  const shift = (months: number) =>
    setView(new Date(view.getFullYear(), view.getMonth() + months, 1));

  const select = (day: number) => {
    onChange?.(new Date(view.getFullYear(), view.getMonth(), day));
    setOpen(false);
  };

  return (
    <div
      className={cn('relative w-full max-w-[300px] min-w-[200px]', className)}
      onClick={(event) => event.stopPropagation()}
    >
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (next && value) setView(value);
          setOpen(next);
        }}
      >
        <PopoverPrimitive.Trigger asChild>
          <div
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="flex h-14 cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none hover:border-glass-foreground focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand"
          >
            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{label}</span>
            <MdExpandMore
              className={cn(
                '-m-1 shrink-0 rounded-full p-1 text-[1.5rem]! text-glass-muted transition-all duration-200 hover:bg-modal-active hover:text-glass-foreground',
                open && 'rotate-180',
              )}
            />
          </div>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            sideOffset={4}
            align="start"
            className="z-9999 box-border min-w-[280px] rounded-[12px] border border-modal-active bg-background p-4 shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                className={navButton}
                onClick={() => shift(-1)}
                aria-label={t('modals.main.settings.previous_month')}
              >
                <MdChevronLeft />
              </button>
              <span className="flex-1 text-center text-[0.875rem] font-semibold text-glass-foreground">
                {month}
              </span>
              <button
                type="button"
                className={navButton}
                onClick={() => shift(1)}
                aria-label={t('modals.main.settings.next_month')}
              >
                <MdChevronRight />
              </button>
            </div>
            <div className="mb-2 grid grid-cols-7 gap-1">
              {weekdays.map((name) => (
                <div
                  key={name}
                  className="py-2 text-center text-[0.75rem] font-medium text-glass-muted"
                >
                  {name}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: blanks }, (_, index) => (
                <div key={`blank-${index}`} />
              ))}
              {Array.from({ length: days }, (_, index) => {
                const day = index + 1;
                const date = new Date(view.getFullYear(), view.getMonth(), day).toDateString();
                const selected = value?.toDateString() === date;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => select(day)}
                    className={cn(
                      'box-border flex aspect-square min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-full border-2 border-solid border-transparent bg-transparent p-0 font-[inherit] text-[0.875rem] text-glass-foreground transition-all duration-150 hover:bg-modal-active',
                      date === today && 'border-brand',
                      selected &&
                        'bg-brand font-semibold text-white hover:bg-brand hover:opacity-90',
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

export default DatePicker;

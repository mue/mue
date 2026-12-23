import { cn } from 'cn';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';

import { useLanguage, useT } from '@/lib/i18n';

type Props = {
  value?: Date;
  onChange?: (date: Date) => void;
  hideYear?: boolean;
  className?: string;
};

type WeekLocale = Intl.Locale & { getWeekInfo?: () => { firstDay: number } };
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const firstWeekday = (locale: string) => {
  return (((new Intl.Locale(locale) as WeekLocale).getWeekInfo?.().firstDay ?? 0) % 7) as Weekday;
};

const navButton =
  'flex cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-1 text-glass-muted transition-all duration-200 hover:bg-modal-active hover:text-glass-foreground [&_svg]:text-[1.25rem]';

export function DatePicker({ value, onChange, hideYear, className }: Props) {
  const t = useT();
  const locale = useLanguage();

  const [open, setOpen] = useState(false);

  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, options);

    return (date: Date) => formatter.format(date);
  };

  const year = hideYear ? undefined : 'numeric';
  const month = format({ month: 'long', year });
  const label = value
    ? format({ day: '2-digit', month: '2-digit', year })(value)
    : t('settings.controls.select_date');

  return (
    <div
      className={cn('relative w-full max-w-[300px] min-w-[200px]', className)}
      onClick={(event) => event.stopPropagation()}
    >
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <div
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={open}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setOpen(!open);
              }
            }}
            className="flex h-14 cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none hover:border-glass-foreground focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand"
          >
            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{label}</span>

            <ChevronDownIcon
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
            onOpenAutoFocus={(event) => event.preventDefault()}
            className="z-9999 box-border min-w-[280px] rounded-[12px] border border-modal-active bg-background p-4 shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          >
            <DayPicker
              mode="single"
              required
              autoFocus
              selected={value}
              defaultMonth={value}
              onSelect={(date) => {
                onChange?.(date);
                setOpen(false);
              }}
              dir={document.documentElement.dir}
              lang={locale}
              navLayout="around"
              weekStartsOn={firstWeekday(locale)}
              formatters={{ formatCaption: month, formatWeekdayName: format({ weekday: 'short' }) }}
              labels={{
                labelGrid: month,
                labelWeekday: format({ weekday: 'long' }),
                labelDayButton: format({ weekday: 'long', day: 'numeric', month: 'long', year }),
                labelPrevious: () => t('settings.controls.previous_month'),
                labelNext: () => t('settings.controls.next_month'),
              }}
              components={{
                Chevron: ({ orientation }) =>
                  orientation === 'left' ? <ChevronLeftIcon /> : <ChevronRightIcon />,
              }}
              classNames={{
                month: 'grid grid-cols-[auto_1fr_auto] items-center gap-2',
                month_caption: 'text-center text-[0.875rem] font-semibold text-glass-foreground',
                button_previous: navButton,
                button_next: navButton,
                month_grid: 'col-span-3 w-full border-separate border-spacing-1',
                weekday: 'py-2 text-center text-[0.75rem] font-medium text-glass-muted',
                day: 'p-0',
                day_button:
                  'mx-auto box-border flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-solid border-transparent bg-transparent p-0 font-[inherit] text-[0.875rem] text-glass-foreground outline-none transition-all duration-150 hover:bg-modal-active focus-visible:ring-3 focus-visible:ring-brand',
                today: '[&>button]:border-brand',
                selected:
                  '[&>button]:bg-brand [&>button]:font-semibold [&>button]:text-white [&>button:hover]:bg-brand [&>button:hover]:opacity-90',
              }}
            />
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

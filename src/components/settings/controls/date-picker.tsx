import { cn } from 'cn';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { useState, type ComponentProps } from 'react';
import { DayPicker } from 'react-day-picker';

import { menuChevron, menuContent, menuField } from '@/components/settings/controls/menu-classes';
import { Hint } from '@/components/ui/hint';
import { useLanguage, useT } from '@/lib/i18n';

type Props = {
  label: string;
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
  'flex cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-1 text-muted-foreground transition-all duration-200 not-aria-disabled:hover:bg-secondary not-aria-disabled:hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40 [&_svg]:text-[18px]';

function MonthButton(props: ComponentProps<'button'>) {
  return (
    <Hint label={props['aria-label']}>
      <button type="button" {...props} />
    </Hint>
  );
}

export function DatePicker({ label, value, onChange, hideYear, className }: Props) {
  const t = useT();
  const locale = useLanguage();

  const [open, setOpen] = useState(false);

  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, options);

    return (date: Date) => formatter.format(date);
  };

  const year = hideYear ? undefined : 'numeric';
  const month = format({ month: 'long', year });
  const text = value
    ? format({ day: '2-digit', month: '2-digit', year })(value)
    : t('settings.controls.select_date');

  return (
    <div className={cn('relative min-w-[130px]', className)}>
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <div
            role="button"
            tabIndex={0}
            aria-label={`${label}: ${text}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setOpen(!open);
              }
            }}
            className={menuField}
          >
            <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{text}</span>

            <ChevronDownIcon
              className={cn(menuChevron, 'transition-transform duration-200', open && 'rotate-180')}
            />
          </div>
        </PopoverPrimitive.Trigger>

        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            sideOffset={4}
            align="end"
            onOpenAutoFocus={(event) => event.preventDefault()}
            className={cn(menuContent, 'min-w-[280px] p-4')}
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
                PreviousMonthButton: MonthButton,
                NextMonthButton: MonthButton,
                Chevron: ({ orientation }) =>
                  orientation === 'left' ? <ChevronLeftIcon /> : <ChevronRightIcon />,
              }}
              classNames={{
                month: 'grid grid-cols-[auto_1fr_auto] items-center gap-2',
                month_caption: 'text-center text-[14px] font-semibold text-foreground',
                button_previous: navButton,
                button_next: navButton,
                month_grid: 'col-span-3 w-full border-separate border-spacing-1',
                weekday: 'py-2 text-center text-[12px] font-medium text-muted-foreground',
                day: 'p-0',
                day_button:
                  'mx-auto box-border flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-solid border-transparent bg-transparent p-0 font-[inherit] text-[14px] text-foreground outline-none transition-all duration-150 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-brand',
                today: '[&>button]:border-brand',
                selected:
                  '[&>button]:bg-brand [&>button]:font-semibold [&>button]:text-primary-foreground [&>button:hover]:bg-brand [&>button:hover]:opacity-90',
              }}
            />
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

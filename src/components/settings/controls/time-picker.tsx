import { cn } from 'cn';
import { ClockIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useId, useRef, useState } from 'react';

import { menuContent, menuField, menuList } from '@/components/settings/controls/menu-classes';
import { useLanguage, useT } from '@/lib/i18n';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute);

const twoDigits = (number: number) => String(number).padStart(2, '0');

const timeFormat = (locale: string) => {
  const { hour12 } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();

  return new Intl.DateTimeFormat(locale, {
    hour: hour12 ? 'numeric' : '2-digit',
    minute: '2-digit',
  });
};

function hourNames(format: Intl.DateTimeFormat) {
  return HOURS.map((hour) => {
    return format
      .formatToParts(new Date(2000, 0, 1, hour))
      .filter(({ type }) => type === 'hour' || type === 'dayPeriod')
      .map(({ value }) => value)
      .join(' ');
  });
}

const centreChosen = (list: HTMLDivElement | null) => {
  const chosen = list?.querySelector('input:checked')?.parentElement;

  if (list && chosen) {
    list.scrollTop = chosen.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2;
  }
};

type ColumnProps = {
  label: string;
  names: string[];
  value: number | null;
  onChange: (value: number) => void;
};

function Column({ label, names, value, onChange }: ColumnProps) {
  const group = useId();

  return (
    <div
      ref={centreChosen}
      role="radiogroup"
      aria-label={label}
      className={cn(menuList, 'relative min-w-16 flex-1')}
    >
      {names.map((name, index) => (
        <label
          key={name}
          className={cn(
            'relative flex h-9 cursor-pointer items-center justify-center rounded-[8px] px-3 whitespace-nowrap tabular-nums has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset',
            index === value
              ? 'bg-brand font-semibold text-primary-foreground'
              : 'text-foreground hover:bg-secondary',
          )}
        >
          <input
            type="radio"
            name={group}
            checked={index === value}
            onChange={() => onChange(index)}
            className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
          />
          {name}
        </label>
      ))}
    </div>
  );
}

type Props = { label: string; value: string; onChange: (time: string) => void };

export function TimePicker({ label, value, onChange }: Props) {
  const t = useT();
  const format = timeFormat(useLanguage());

  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);

  const [hour = null, minute = null] = value ? value.split(':').map(Number) : [];

  const text =
    hour === null || minute === null
      ? t('settings.controls.select_time')
      : format.format(new Date(2000, 0, 1, hour, minute));

  const choose = (nextHour: number, nextMinute: number) => {
    onChange(`${twoDigits(nextHour)}:${twoDigits(nextMinute)}`);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={`${label}: ${text}`} className={cn(menuField, 'min-w-[130px]')}>
        <span className="flex-1 truncate">{text}</span>
        <ClockIcon className="shrink-0 text-[16px] text-muted-foreground" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          ref={content}
          sideOffset={4}
          align="end"
          aria-label={label}
          className={cn(menuContent, 'min-w-(--radix-popover-trigger-width)')}
          onOpenAutoFocus={(event) => {
            event.preventDefault();

            const inputs = [...content.current!.querySelectorAll('input')];
            const start = inputs.find(({ checked }) => checked) ?? inputs[0];

            start?.focus({ preventScroll: true });
          }}
        >
          <div className="flex divide-x divide-border">
            <Column
              label={t('settings.controls.hour')}
              names={hourNames(format)}
              value={hour}
              onChange={(next) => choose(next, minute ?? 0)}
            />

            <Column
              label={t('settings.controls.minute')}
              names={MINUTES.map(twoDigits)}
              value={minute}
              onChange={(next) => choose(hour ?? 0, next)}
            />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

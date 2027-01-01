import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { ChevronRightIcon, RotateCcwIcon } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';

import { useControl, type ControlProps } from '@/components/settings/controls/control';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/lib/i18n';
import { useSettingActions, useSettingsChanged, type SettingPath } from '@/lib/settings';

import { postEvent } from '@/features/stats/api/stats';

const row =
  'relative box-border flex min-h-15 items-center gap-x-4 gap-y-2.5 px-4 py-2.5 transition-[background-color,opacity] duration-150 first:rounded-t-[12px] last:rounded-b-[12px] in-data-compact:min-h-12 in-data-compact:gap-x-3 in-data-compact:px-3 in-data-compact:py-2 in-data-compact:has-[.slider-range]:flex-nowrap';

const clickThrough =
  'pointer-events-none min-w-0 [&_:is(a,button,input,label,[role=button])]:pointer-events-auto';

const rowTitle = 'text-[14px] font-medium text-foreground in-data-compact:text-[13px]';
const rowDescription =
  'mt-0.5 text-[13px] leading-[1.4] text-pretty text-muted-foreground in-data-compact:text-[12px]';
const rowIcon = 'grid w-5 shrink-0 place-items-center text-[18px] text-muted-foreground';

type Props = {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  picture?: ReactNode;
  reset?: SettingPath | SettingPath[];
  onReset?: () => void;
  onClick?: () => void;
  stacked?: boolean;
  inactive?: boolean;
  children?: ReactNode;
};

type ResetProps = { paths: SettingPath[]; title: ReactNode; onReset?: () => void };

function ResetButton({ paths, title, onReset }: ResetProps) {
  const t = useT();
  const changed = useSettingsChanged(paths);
  const { resetSetting } = useSettingActions();

  const label =
    typeof title === 'string'
      ? t('settings.controls.reset', { setting: title })
      : t('common.actions.reset');

  const reset = (event: MouseEvent<HTMLButtonElement>) => {
    const control = event.currentTarget
      .closest('[data-row]')
      ?.querySelector<HTMLElement>('[data-control] :is(input, button, [tabindex="0"])');

    paths.forEach(resetSetting);
    onReset?.();
    control?.focus({ preventScroll: true });
  };

  return (
    <span className="-mx-2 grid w-8 shrink-0 place-items-center in-data-compact:-mx-1.5 in-data-compact:w-7">
      <IconButton
        variant="ghost"
        size="sm"
        label={label}
        side="top"
        onClick={reset}
        className={cn(
          'transition-[opacity,visibility,background-color,color] duration-200 in-data-compact:size-7',
          !changed && 'invisible opacity-0',
        )}
      >
        <RotateCcwIcon />
      </IconButton>
    </span>
  );
}

export function Row({
  title,
  description,
  icon,
  picture,
  reset,
  onReset,
  onClick,
  stacked,
  inactive,
  children,
}: Props) {
  const heading = (
    <>
      <div
        inert={inactive}
        className={cn('min-w-0 flex-1', !stacked && 'basis-40 in-data-compact:basis-24')}
      >
        {onClick ? (
          <button
            type="button"
            onClick={onClick}
            className={cn(
              rowTitle,
              'cursor-pointer border-0 bg-transparent p-0 text-start [font-family:inherit] after:absolute after:inset-0 after:rounded-[inherit] after:content-[""] focus-visible:after:ring-2 focus-visible:after:ring-ring',
            )}
          >
            {title}
          </button>
        ) : (
          <span className={rowTitle}>{title}</span>
        )}

        {description && <div className={rowDescription}>{description}</div>}
      </div>

      {reset && <ResetButton paths={[reset].flat()} title={title} onReset={onReset} />}
    </>
  );

  return (
    <div
      data-row
      className={cn(
        row,
        stacked ? 'flex-col items-stretch! justify-center' : !onClick && 'flex-wrap',
        onClick && 'group/row hover:bg-secondary',
        inactive && 'cursor-not-allowed opacity-50',
      )}
    >
      {icon && <span className={rowIcon}>{icon}</span>}
      {picture && <span className="flex shrink-0">{picture}</span>}

      {stacked ? <div className="flex items-center gap-4">{heading}</div> : heading}

      {children && (
        <div
          data-control
          inert={inactive}
          className={cn(
            'relative z-1 flex max-w-full gap-2',
            stacked ? 'flex-col items-stretch' : 'flex-wrap items-center',
            onClick && clickThrough,
          )}
        >
          {children}
        </div>
      )}

      {onClick && (
        <ChevronRightIcon className="pointer-events-none shrink-0 text-[18px] text-muted-foreground transition-[translate] duration-200 ease-out-expo group-hover/row:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180 rtl:group-hover/row:-translate-x-0.5" />
      )}
    </div>
  );
}

type SwitchRowProps = Omit<ControlProps<boolean>, 'name'> & {
  name?: ControlProps<boolean>['name'];
  value?: boolean;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
};

export function SwitchRow({
  name,
  value,
  title,
  description,
  icon,
  onChange,
  disabled,
}: SwitchRowProps) {
  const [checked, setChecked] = useControl<boolean>(name, value ?? false);

  const toggle = (next: boolean) => {
    setChecked(next);
    onChange?.(next);

    if (name) {
      postEvent('setting', `${name} ${next ? 'enabled' : 'disabled'}`);
    }
  };

  return (
    <label
      className={cn(
        row,
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-secondary',
      )}
    >
      {icon && <span className={rowIcon}>{icon}</span>}

      <span className="min-w-0 flex-1">
        <span className={cn(rowTitle, 'block')}>{title}</span>
        {description && <span className={cn(rowDescription, 'block')}>{description}</span>}
      </span>

      <Switch name={name} checked={checked} onChange={toggle} disabled={disabled} />
    </label>
  );
}

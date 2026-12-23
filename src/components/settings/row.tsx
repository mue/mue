import { cn } from 'cn';
import { ChevronRightIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { useControl, type ControlProps } from '@/components/settings/controls/control';
import { Switch } from '@/components/ui/switch';
import { useT } from '@/lib/i18n';
import { useSettingActions, useSettingsChanged, type SettingPath } from '@/lib/settings';

import { postEvent } from '@/features/stats/api/stats';

const row =
  'relative box-border flex min-h-15 items-center gap-x-4 gap-y-2.5 px-4 py-2.5 transition-[background-color,opacity] duration-150 first:rounded-t-[12px] last:rounded-b-[12px] in-data-compact:min-h-11 in-data-compact:gap-x-3 in-data-compact:px-3 in-data-compact:py-1.5';

const rowTitle = 'text-[14px] font-medium text-foreground in-data-compact:text-[13px]';
const rowDescription =
  'mt-0.5 text-[13px] leading-[1.4] text-pretty text-muted-foreground in-data-compact:text-[12px]';
const rowIcon = 'grid w-5 shrink-0 place-items-center text-[18px] text-muted-foreground';

type Props = {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  reset?: SettingPath | SettingPath[];
  onReset?: () => void;
  onClick?: () => void;
  stacked?: boolean;
  inactive?: boolean;
  children?: ReactNode;
};

function ResetButton({
  paths,
  titleId,
  onReset,
}: {
  paths: SettingPath[];
  titleId: string;
  onReset?: () => void;
}) {
  const t = useT();
  const changed = useSettingsChanged(paths);
  const { resetSetting } = useSettingActions();

  if (!changed) {
    return null;
  }

  return (
    <button
      type="button"
      aria-describedby={titleId}
      onClick={() => {
        paths.forEach(resetSetting);
        onReset?.();
      }}
      className="ms-2 cursor-pointer rounded-[4px] border-0 bg-transparent p-0 text-[13px] font-medium text-brand-ink hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {t('common.actions.reset')}
    </button>
  );
}

export function Row({
  title,
  description,
  icon,
  reset,
  onReset,
  onClick,
  stacked,
  inactive,
  children,
}: Props) {
  const id = useId();

  return (
    <div
      inert={inactive}
      className={cn(
        row,
        stacked ? 'flex-col items-stretch! justify-center' : 'flex-wrap',
        onClick && 'hover:bg-secondary',
        inactive && 'opacity-50',
      )}
    >
      {icon && <span className={rowIcon}>{icon}</span>}

      <div className={cn('min-w-0', !stacked && 'flex-1 basis-40 in-data-compact:basis-24')}>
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
          <span id={id} className={rowTitle}>
            {title}
          </span>
        )}

        {reset && <ResetButton paths={[reset].flat()} titleId={id} onReset={onReset} />}
        {description && <div className={rowDescription}>{description}</div>}
      </div>

      {children && (
        <div
          className={cn(
            'relative z-1 flex max-w-full gap-2',
            stacked ? 'flex-col items-stretch' : 'flex-wrap items-center',
          )}
        >
          {children}
        </div>
      )}

      {onClick && (
        <ChevronRightIcon className="shrink-0 text-[18px] text-muted-foreground rtl:rotate-180" />
      )}
    </div>
  );
}

type SwitchRowProps = ControlProps<boolean> & {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
};

export function SwitchRow({ name, title, description, icon, onChange, disabled }: SwitchRowProps) {
  const [checked, setChecked] = useControl<boolean>(name, false);

  const toggle = (next: boolean) => {
    setChecked(next);
    onChange?.(next);
    postEvent('setting', `${name} ${next ? 'enabled' : 'disabled'}`);
  };

  return (
    <label className={cn(row, disabled ? 'opacity-50' : 'cursor-pointer hover:bg-secondary')}>
      {icon && <span className={rowIcon}>{icon}</span>}

      <span className="min-w-0 flex-1">
        <span className={cn(rowTitle, 'block')}>{title}</span>
        {description && <span className={cn(rowDescription, 'block')}>{description}</span>}
      </span>

      <Switch checked={checked} onChange={toggle} disabled={disabled} />
    </label>
  );
}

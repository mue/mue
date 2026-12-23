import type { ReactNode } from 'react';
import { cn } from 'cn';
import { postEvent } from '@/features/stats/api/stats';
import { announce, useControl, type ControlProps } from '@/components/settings/controls/control';

type Props = Omit<ControlProps<boolean>, 'name'> & {
  name?: ControlProps<boolean>['name'];
  value?: boolean;
  text?: ReactNode;
  header?: boolean;
};

export function Switch({ name, value, text, header, element, onChange, disabled }: Props) {
  const [checked, setChecked] = useControl<boolean>(name, value ?? false);

  const toggle = () => {
    const next = !checked;
    setChecked(next);
    onChange?.(next);
    if (name) postEvent('setting', `${name} ${next ? 'enabled' : 'disabled'}`);
    announce(element);
  };

  return (
    <div className="flex w-full items-center justify-between py-2">
      {!header && <span className="flex-1 text-glass-foreground">{text}</span>}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof text === 'string' ? text : (name ?? undefined)}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          'relative h-8 w-[52px] shrink-0 cursor-pointer rounded-2xl border-0 p-0 mt-0! transition duration-200 focus-visible:ring-3 focus-visible:ring-brand focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-brand' : 'bg-modal-active',
        )}
      >
        <span
          className={cn(
            'absolute top-1 left-1 size-6 rounded-full bg-glass-foreground shadow-[0_2px_4px_rgb(0_0_0/20%)] transition duration-200',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  );
}

export default Switch;

import type { ReactNode } from 'react';
import { MdCheck } from 'react-icons/md';
import { cn } from 'cn';
import variables from '@/config/variables';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import { announce, type ControlProps } from '@/components/settings/controls/control';

type Props = ControlProps<boolean> & { text?: ReactNode };

export function Checkbox({ name, text, category, element, onChange, disabled }: Props) {
  const checked = useRawSetting(name) === 'true';

  const toggle = () => {
    const value = !checked;
    setRawSetting(name, String(value));
    onChange?.(value);
    variables.stats.postEvent('setting', `${name} ${value ? 'enabled' : 'disabled'}`);
    announce({ category, element });
  };

  return (
    <label
      className={cn(
        'group/checkbox relative flex w-full cursor-pointer items-center justify-between py-2',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <span
        className={cn(
          'flex-1 text-[1rem] text-glass-foreground transition-colors duration-200',
          !disabled && 'group-hover/checkbox:text-brand',
        )}
      >
        {text}
      </span>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={toggle}
        disabled={disabled}
        className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        className={cn(
          'pointer-events-none flex size-6 shrink-0 items-center justify-center rounded-[6px] border-2 transition-all duration-200 peer-focus-visible:ring-3 peer-focus-visible:ring-brand',
          checked ? 'border-brand bg-brand' : 'border-modal-active bg-modal text-glass-foreground',
        )}
      >
        {checked && (
          <MdCheck className="animate-in text-[1.125rem]! text-white duration-300 ease-[cubic-bezier(0.68,-0.55,0.265,1.55)] zoom-in-0 fade-in-0" />
        )}
      </span>
    </label>
  );
}

export default Checkbox;

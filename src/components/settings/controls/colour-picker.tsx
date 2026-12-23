import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { useT } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { fieldLabel } from '@/components/settings/controls/control';
import { ResetLink } from '@/components/settings/controls/reset-link';

type ColourEvent = { target: { value: string } };

type Props = {
  name: string;
  label?: string;
  category?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (event: ColourEvent) => void;
};

export function ColourPicker({
  name,
  label,
  category,
  defaultValue = '#ffffff',
  value: controlled,
  onChange,
}: Props) {
  const t = useT();
  const stored = useRawSetting(name);
  const input = useRef<HTMLInputElement>(null);
  const refresh = useRef<ReturnType<typeof setTimeout>>(undefined);
  const value = controlled ?? (stored || defaultValue);

  useEffect(() => () => clearTimeout(refresh.current), []);

  const change = (event: ColourEvent) => {
    if (controlled === undefined) {
      setRawSetting(name, event.target.value);
      clearTimeout(refresh.current);
      refresh.current = setTimeout(() => EventBus.emit('refresh', category), 500);
    }
    onChange?.(event);
  };

  return (
    <div className="flex w-[300px] flex-col gap-2">
      {label && (
        <div className="mb-2 flex items-center justify-between">
          <label className={fieldLabel}>{label}</label>
          <ResetLink
            onReset={() => {
              change({ target: { value: defaultValue } });
              toast(t('toasts.reset'));
            }}
          />
        </div>
      )}
      <div
        role="button"
        tabIndex={0}
        aria-label={label || name}
        onClick={(event) => {
          event.stopPropagation();
          input.current?.click();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            input.current?.click();
          }
        }}
        className="relative flex h-14 cursor-pointer items-center gap-3 rounded-[12px] border border-modal-active bg-modal px-4 text-glass-foreground transition-all duration-200 outline-none hover:border-glass-foreground focus-visible:ring-3 focus-visible:ring-brand"
      >
        <div
          className="size-7 shrink-0 rounded-full shadow-[0_0_0_1px_var(--modal-active)] transition-shadow duration-200"
          style={{ backgroundColor: value }}
        />
        <span className="flex-1 font-[inherit] text-[1rem]">{value}</span>
        <input
          ref={input}
          type="color"
          name={name}
          value={value}
          onChange={change}
          tabIndex={-1}
          className="absolute inset-0 -z-1 size-full cursor-pointer opacity-0"
        />
      </div>
    </div>
  );
}

export default ColourPicker;

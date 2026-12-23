import type { ReactNode } from 'react';
import { cn } from 'cn';
import variables from '@/config/variables';
import { useTranslation } from '@/lib/i18n/translation-context';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { announce, fieldLabel, type ControlProps } from '@/components/settings/controls/control';

type Option = { name: ReactNode; value: string; disabled?: boolean };
type Props = ControlProps<string> & { title?: ReactNode; options: Option[] };

export function Radio({ name, title, options, category, element, onChange, disabled }: Props) {
  const { changeLanguage, language } = useTranslation();
  const stored = useRawSetting(name);
  const value = name === 'language' ? language : stored;

  const select = (next: string) => {
    if (next === 'loading') return;
    if (name === 'language') changeLanguage(next);
    else setRawSetting(name, next);
    onChange?.(next);
    variables.stats.postEvent('setting', `${name} from ${value} to ${next}`);
    if (name === 'language') EventBus.emit('refresh', category);
    else announce({ category, element });
  };

  return (
    <div className="w-full">
      {title && (
        <div className="mb-[18px]">
          <label className={fieldLabel}>{title}</label>
        </div>
      )}
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={name}>
        {options.map((option) => {
          const selected = value === option.value;
          const off = option.disabled || disabled;
          return (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer items-center justify-between rounded-[12px] bg-modal px-5 py-4 shadow-[0_0_0_1px_var(--modal-active)] transition-all duration-200 hover:-translate-y-px hover:bg-modal-secondary active:translate-y-0',
                off && 'pointer-events-none cursor-not-allowed opacity-50',
              )}
            >
              <span className="pointer-events-none flex-1 text-[0.9375rem] text-glass-foreground">
                {option.name}
              </span>
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => select(option.value)}
                disabled={off}
                aria-label={typeof option.name === 'string' ? option.name : option.value}
                className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
              />
              <span
                className={cn(
                  'pointer-events-none ml-5 flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 bg-modal-secondary transition-all duration-200 peer-focus-visible:ring-3 peer-focus-visible:ring-brand',
                  selected ? 'border-brand' : 'border-modal-active',
                )}
              >
                {selected && (
                  <span className="size-3 animate-in rounded-full bg-brand duration-300 ease-[cubic-bezier(0.68,-0.55,0.265,1.55)] zoom-in-0 fade-in-0" />
                )}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default Radio;

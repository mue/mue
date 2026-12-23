import type { ChangeEvent } from 'react';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { useT } from '@/lib/i18n';
import { ResetLink } from '@/components/settings/controls/reset-link';
import {
  announce,
  defaultOf,
  fieldLabel,
  useControl,
  type ControlProps,
} from '@/components/settings/controls/control';

type Props = Omit<ControlProps<string>, 'name'> & {
  name?: ControlProps<string>['name'];
  value?: string;
  title?: string;
  placeholder?: string;
  textarea?: boolean;
  customcss?: boolean;
  upperCaseFirst?: boolean;
  fullWidth?: boolean;
};

const field =
  'rounded-[12px] border border-modal-active bg-modal text-[1rem] text-glass-foreground outline-none transition duration-200 placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground';

export function Text({
  name,
  title,
  placeholder,
  textarea,
  customcss,
  upperCaseFirst,
  fullWidth,
  element,
  onChange,
  value: initial,
}: Props) {
  const t = useT();
  const [value, setValue] = useControl<string>(name, initial ?? '');

  const change = (next: string) => {
    const text = upperCaseFirst ? next.charAt(0).toUpperCase() + next.slice(1) : next;
    setValue(text);
    onChange?.(text);
    announce(element);
  };

  const update = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    change(event.target.value);

  return (
    <div className={cn('mt-2.5 flex flex-col', fullWidth ? 'w-full' : 'w-[300px]')}>
      <div className="flex flex-col gap-2">
        {title && (
          <div className="mb-2 flex items-center justify-between">
            <label className={fieldLabel}>{title}</label>
            <ResetLink
              onReset={() => {
                change(name ? defaultOf<string>(name) : '');
                toast(t('toasts.reset'));
              }}
            />
          </div>
        )}
        {textarea ? (
          <textarea
            value={value}
            onChange={update}
            spellCheck={false}
            rows={4}
            className={cn(field, 'min-h-[100px] resize-y p-4', customcss && 'font-mono')}
          />
        ) : (
          <input
            type="text"
            value={value}
            onChange={update}
            placeholder={placeholder || ''}
            className={cn(field, 'h-14 px-4 py-0')}
          />
        )}
      </div>
    </div>
  );
}

export default Text;

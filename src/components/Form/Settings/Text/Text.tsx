import type { ChangeEvent } from 'react';
import { MdRefresh } from 'react-icons/md';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { useT } from 'contexts';
import { setRawSetting, useRawSetting } from 'lib/settings';
import { announce, fieldLabel, resetLink, type ControlProps } from '../control';

type Props = ControlProps<string> & {
  title?: string;
  placeholder?: string;
  default?: string;
  textarea?: boolean;
  customcss?: boolean;
  upperCaseFirst?: boolean;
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
  category,
  element,
  onChange,
  ...props
}: Props) {
  const t = useT();
  const value = useRawSetting(name) ?? '';

  const change = (next: string) => {
    const text = upperCaseFirst ? next.charAt(0).toUpperCase() + next.slice(1) : next;
    setRawSetting(name, text);
    onChange?.(text);
    announce({ category, element });
  };

  const update = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    change(event.target.value);

  return (
    <div className="mt-2.5 flex w-[300px] flex-col">
      <div className="flex flex-col gap-2">
        {title && (
          <div className="mb-2 flex items-center justify-between">
            <label className={fieldLabel}>{title}</label>
            <button
              type="button"
              className={resetLink}
              onClick={() => {
                change(props.default || '');
                toast(t('toasts.reset'));
              }}
            >
              <MdRefresh />
              {t('modals.main.settings.buttons.reset')}
            </button>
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
            className={cn(field, 'box-border h-14 px-4')}
          />
        )}
      </div>
    </div>
  );
}

export default Text;

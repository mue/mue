import { useField } from '@mue/ui/field';
import { cn } from 'cn';
import type { ChangeEvent } from 'react';

import { field } from '@/components/classes';
import { announce, useControl, type ControlProps } from '@/components/settings/controls/control';

type Props = Omit<ControlProps<string>, 'name' | 'disabled'> & {
  name?: ControlProps<string>['name'];
  value?: string;
  label: string;
  placeholder?: string;
  code?: boolean;
  fullWidth?: boolean;
};

export function Text({
  name,
  label,
  placeholder,
  code,
  fullWidth,
  element,
  onChange,
  value: initial,
}: Props) {
  const inField = useField();
  const [value, setValue] = useControl<string>(name, initial ?? '');

  const change = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const text = event.target.value;

    setValue(text);
    onChange?.(text);
    announce(element);
  };

  if (code) {
    return (
      <textarea
        value={value}
        onChange={change}
        aria-label={label}
        spellCheck={false}
        rows={14}
        className={cn(field, 'h-auto w-full resize-y py-3 font-mono! text-[13px] leading-[1.6]')}
      />
    );
  }

  return (
    <input
      {...inField}
      type="text"
      value={value}
      onChange={change}
      aria-label={label}
      placeholder={placeholder}
      className={cn(field, fullWidth ? 'w-full' : 'w-[220px] max-w-full')}
    />
  );
}

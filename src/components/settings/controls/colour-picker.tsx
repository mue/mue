import { cn } from 'cn';

import { field } from '@/components/classes';
import {
  useControlValue,
  useWriteControl,
  type ControlProps,
} from '@/components/settings/controls/control';

type FieldProps = { value: string; label: string; onChange: (value: string) => void };

export function ColourField({ value, label, onChange }: FieldProps) {
  return (
    <label
      className={cn(
        field,
        'relative flex cursor-pointer items-center gap-2.5 text-[14px]! uppercase has-focus-visible:ring-2 has-focus-visible:ring-ring',
      )}
    >
      <span
        className="size-5 shrink-0 rounded-full ring-1 ring-border"
        style={{ backgroundColor: value }}
      />

      {value}

      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
}

type Props = { name: ControlProps<string>['name']; label: string };

export function ColourPicker({ name, label }: Props) {
  const value = useControlValue<string>(name) || '#ffffff';
  const writeControl = useWriteControl();

  return <ColourField value={value} label={label} onChange={(next) => writeControl(name, next)} />;
}

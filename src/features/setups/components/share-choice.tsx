import { cn } from 'cn';

import { Checkbox } from '@/components/ui/checkbox';

type Props = {
  title: string;
  summary?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
};

export function ShareChoice({ title, summary, checked, disabled = false, onChange }: Props) {
  return (
    <label
      className={cn(
        '-mx-2 flex items-start gap-3 rounded-[8px] px-2 py-1.5 text-[14px] transition-opacity duration-150 motion-reduce:transition-none',
        disabled ? 'opacity-50' : 'cursor-pointer hover:bg-secondary',
      )}
    >
      <Checkbox checked={checked} disabled={disabled} onChange={onChange} className="mt-px" />

      <span className="min-w-0">
        <span className="block">{title}</span>

        {summary && (
          <span className="block truncate text-[13px] text-muted-foreground">{summary}</span>
        )}
      </span>
    </label>
  );
}

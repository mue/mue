import type { ChangeEvent } from 'react';
import { MdSearch } from 'react-icons/md';
import { cn } from 'cn';

type Props = {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  fullWidth?: boolean;
  compact?: boolean;
};

export function SearchInput({ value, onChange, placeholder, fullWidth, compact }: Props) {
  return (
    <div
      className={cn(
        'relative flex items-center',
        compact ? 'w-auto flex-1' : fullWidth ? 'w-full' : 'w-[250px]',
      )}
    >
      <MdSearch
        className={cn(
          'pointer-events-none absolute start-4 shrink-0 text-glass-muted',
          compact ? 'w-5 text-[18px]!' : 'text-[1.25rem]!',
        )}
      />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(
          'w-full border border-solid border-modal-active bg-modal font-[inherit] text-glass-foreground outline-none transition duration-200 placeholder:text-glass-muted! hover:border-glass-foreground focus:border-glass-foreground',
          compact
            ? 'h-[38px] rounded-[10px] ps-[42px] pe-3.5 py-0 text-[14px] placeholder:opacity-60'
            : 'h-12 rounded-3xl ps-11 pe-4 py-0 text-[0.9375rem]',
        )}
      />
    </div>
  );
}

export default SearchInput;

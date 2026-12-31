import { cn } from 'cn';
import { SearchIcon } from 'lucide-react';
import type { ChangeEvent } from 'react';

import { field } from '@/components/classes';

type Props = {
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  onOpen?: () => void;
};

export function SearchInput({ value, onChange, placeholder, onOpen }: Props) {
  return (
    <div className="relative flex min-w-0 flex-1 items-center">
      <SearchIcon className="pointer-events-none absolute start-3 text-[15px] text-muted-foreground" />

      <input
        type="text"
        value={value}
        onChange={onChange}
        onClick={onOpen}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(field, 'w-full ps-9')}
      />
    </div>
  );
}

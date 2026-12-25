import { InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex items-start gap-3 rounded-[12px] bg-muted px-4 py-3 text-[13px] leading-[1.5] text-pretty text-foreground"
    >
      <InfoIcon aria-hidden className="mt-px shrink-0 text-[18px] text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

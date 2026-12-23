import type { ReactNode } from 'react';

import { fieldLabel } from '@/components/classes';

type Props = { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode };

export function Field({ label, hint, error, children }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className={fieldLabel}>{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted-foreground">{hint}</span>}

      {error && (
        <span role="alert" className="text-[13px] text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

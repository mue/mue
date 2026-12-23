import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';

export function GlassAction({
  label,
  className,
  ...props
}: { label: string } & ComponentProps<'button'>) {
  return (
    <Hint label={label}>
      <button
        type="button"
        aria-label={label}
        className={cn(glassIconButton, className)}
        {...props}
      />
    </Hint>
  );
}

import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';

export function GlassAction({
  label,
  className,
  type = 'button',
  disabled,
  onClick,
  ...props
}: { label: string } & ComponentProps<'button'>) {
  return (
    <Hint label={label}>
      <button
        type={disabled ? 'button' : type}
        aria-label={label}
        aria-disabled={disabled || undefined}
        className={cn(glassIconButton, className)}
        onClick={disabled ? undefined : onClick}
        {...props}
      />
    </Hint>
  );
}

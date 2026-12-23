import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { Hint } from '@/components/ui/hint';
import { useSetting } from '@/lib/settings';

export function useNavbarButton() {
  const plain = useSetting('app.widgetStyle') === 'legacy';
  const zoom = useSetting('navbar.zoom');

  return {
    className: plain ? 'glass-button-plain' : 'glass-button',
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

export function NavbarButton({
  label,
  subtitle,
  className,
  ...props
}: { label: string; subtitle?: string } & ComponentProps<'button'>) {
  const button = useNavbarButton();

  return (
    <Hint label={label} subtitle={subtitle}>
      <button
        aria-label={label}
        className={cn('navbarButton', button.className, className)}
        style={button.style}
        {...props}
      />
    </Hint>
  );
}

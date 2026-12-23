import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { Hint } from '@/components/ui/hint';
import { useSetting } from '@/lib/settings';

export function useGlassButton(zoom: number) {
  const plain = useSetting('app.widgetStyle') === 'legacy';

  return {
    className: plain ? 'glass-button-plain' : 'glass-button',
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

export const useNavbarButton = () => useGlassButton(useSetting('navbar.zoom'));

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

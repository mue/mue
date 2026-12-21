import type { ComponentProps, ReactNode } from 'react';
import { cn } from 'cn';
import { useSetting } from 'lib/settings';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function useNavbarButton() {
  const plain = useSetting('widgetStyle') === 'legacy';
  const zoom = useSetting('zoomNavbar');
  return {
    className: plain ? 'glass-button-plain' : 'glass-button',
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

export function Hint({
  label,
  subtitle,
  side,
  children,
}: {
  label: string;
  subtitle?: string;
  side?: ComponentProps<typeof TooltipContent>['side'];
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {subtitle && <span className="text-[8px]">{subtitle}</span>}
      </TooltipContent>
    </Tooltip>
  );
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

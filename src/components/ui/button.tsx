import { cn } from 'cn';
import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';

import { Hint } from '@/components/ui/hint';

const base =
  'box-border inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 px-3.5 text-[14px] font-medium whitespace-nowrap no-underline transition-[background-color,color,box-shadow,filter,scale] duration-150 focus-visible:ring-2 focus-visible:ring-ring active:scale-98 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:text-[16px]';

const outline = 'bg-card text-foreground ring-1 ring-border hover:bg-secondary';
const icon = cn(base, outline, 'size-9 p-0');

const classes = {
  settings: cn(base, outline),
  secondary: cn(base, 'bg-secondary text-foreground ring-1 ring-border hover:bg-card'),
  primary: cn(base, 'bg-brand font-semibold text-primary-foreground hover:brightness-90'),
  destructive: cn(
    base,
    'bg-destructive font-semibold text-white hover:brightness-90 dark:text-ink',
  ),
  icon,
  linkButton: cn(base, outline),
  linkIconButton: icon,
};

export type ButtonProps = {
  type?: keyof typeof classes;
  icon?: ReactNode;
  label?: ReactNode;
  iconPlacement?: 'left' | 'right';
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  tooltipTitle?: string;
  href?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLButtonElement & HTMLAnchorElement>;
};

export function Button({
  type = 'settings',
  icon,
  label,
  iconPlacement,
  onClick,
  disabled,
  tooltipTitle,
  href,
  style,
  ref,
}: ButtonProps) {
  const className = cn(classes[type], iconPlacement === 'right' && 'flex-row-reverse');
  const iconOnly = type === 'icon' || type === 'linkIconButton';
  const name = iconOnly ? tooltipTitle : undefined;

  const element =
    type === 'linkButton' || type === 'linkIconButton' ? (
      <a
        ref={ref}
        className={className}
        onClick={onClick}
        aria-disabled={disabled || undefined}
        aria-label={name}
        href={href}
        style={style}
        target="_blank"
        rel="noopener noreferrer"
      >
        {icon}
        {label}
      </a>
    ) : (
      <button
        ref={ref}
        type="button"
        className={className}
        onClick={onClick}
        disabled={disabled}
        aria-label={name}
        style={style}
      >
        {icon}
        {label}
      </button>
    );

  return iconOnly && tooltipTitle ? <Hint label={tooltipTitle}>{element}</Hint> : element;
}

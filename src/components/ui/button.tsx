import { buttonStyles, iconButtonStyles } from '@mue/ui/button';
import { cn } from 'cn';
import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';

import { Hint } from '@/components/ui/hint';

const classes = {
  settings: buttonStyles(),
  primary: buttonStyles({ variant: 'primary' }),
  destructive: buttonStyles({ variant: 'destructive' }),
  icon: iconButtonStyles(),
  linkButton: buttonStyles(),
  linkIconButton: iconButtonStyles(),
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

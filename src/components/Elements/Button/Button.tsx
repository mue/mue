import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';
import { cn } from 'cn';
import { Hint } from 'components/Hint';

const classes: Record<string, string> = {
  settings: 'btn-settings',
  secondary: 'btn-secondary',
  icon: 'btn-icon',
  navigation: 'btn-navigation',
  collection: 'btn-collection',
  linkIconButton: 'btn-icon',
  linkButton: 'btn-settings',
};

export type ButtonProps = {
  type?: string;
  icon?: ReactNode;
  label?: ReactNode;
  iconPlacement?: 'left' | 'right';
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  active?: boolean;
  disabled?: boolean;
  tooltipTitle?: ReactNode;
  href?: string;
  style?: CSSProperties;
  badge?: ReactNode;
  ref?: Ref<HTMLButtonElement & HTMLAnchorElement>;
};

export function Button({
  type = 'default',
  icon,
  label,
  iconPlacement,
  onClick,
  active,
  disabled,
  tooltipTitle,
  href,
  style,
  badge,
  ref,
}: ButtonProps) {
  const base = classes[type] ?? 'btn-default';
  const className = cn(base, iconPlacement === 'right' && 'flowReverse', active && `${base}-active`);
  const link = type === 'linkButton' || type === 'linkIconButton';

  const element = link ? (
    <a
      ref={ref}
      className={className}
      onClick={onClick}
      aria-disabled={disabled || undefined}
      href={href}
      style={style}
      target="_blank"
      rel="noopener noreferrer"
    >
      {icon}
      {label}
      {badge ? <span className="btn-badge">{badge}</span> : null}
    </a>
  ) : (
    <button
      ref={ref}
      type="button"
      className={className}
      onClick={onClick}
      disabled={disabled}
      style={style}
    >
      {icon}
      {label}
      {badge !== undefined && badge !== null && <span className="btn-badge">{badge}</span>}
    </button>
  );

  if (type === 'icon' || type === 'linkIconButton') {
    return (
      <div className="relative grid">
        {tooltipTitle ? <Hint label={tooltipTitle}>{element}</Hint> : element}
      </div>
    );
  }

  return element;
}

export default Button;

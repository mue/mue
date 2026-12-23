import { buttonStyles, IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';

const classes = {
  settings: buttonStyles(),
  primary: buttonStyles({ variant: 'primary' }),
  destructive: buttonStyles({ variant: 'destructive' }),
  linkButton: buttonStyles(),
};

type CommonProps = {
  icon?: ReactNode;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  disabled?: boolean;
  href?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLButtonElement & HTMLAnchorElement>;
};

type TextProps = CommonProps & {
  type?: keyof typeof classes;
  label?: ReactNode;
  iconPlacement?: 'left' | 'right';
  tooltipTitle?: never;
};

type IconProps = CommonProps & {
  type: 'icon' | 'linkIconButton';
  tooltipTitle: string;
  label?: never;
  iconPlacement?: never;
};

export type ButtonProps = TextProps | IconProps;

const external = { target: '_blank', rel: 'noopener noreferrer' };

export function Button(props: ButtonProps) {
  const { icon, onClick, disabled, href, style, ref } = props;

  if (props.type === 'icon' || props.type === 'linkIconButton') {
    const shared = { label: props.tooltipTitle, onClick, disabled, style, ref };

    return props.type === 'icon' ? (
      <IconButton {...shared}>{icon}</IconButton>
    ) : (
      <IconButton {...shared} asChild>
        <a href={disabled ? undefined : href} {...external}>
          {icon}
        </a>
      </IconButton>
    );
  }

  const { type = 'settings', label, iconPlacement } = props;
  const className = cn(classes[type], iconPlacement === 'right' && 'flex-row-reverse');

  if (type === 'linkButton') {
    return (
      <a
        ref={ref}
        className={className}
        onClick={onClick}
        aria-disabled={disabled || undefined}
        href={disabled ? undefined : href}
        style={style}
        {...external}
      >
        {icon}
        {label}
      </a>
    );
  }

  return (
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
    </button>
  );
}

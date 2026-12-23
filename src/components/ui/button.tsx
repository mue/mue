import type { CSSProperties, MouseEvent, ReactNode, Ref } from 'react';
import { cn } from 'cn';
import { Hint } from '@/components/ui/hint';

const modalButton =
  'flex h-10 cursor-pointer flex-row items-center justify-center gap-5 rounded-[12px] border-0 bg-modal text-base text-glass-foreground no-underline shadow-[0_0_0_1px_var(--glass-ring)] outline-none transition-[background,transform,box-shadow] duration-200 hover:bg-modal-active focus-visible:bg-modal-active focus-visible:shadow-[0_0_0_2px_var(--glass-foreground)] active:scale-98 active:bg-modal-active active:shadow-[0_0_0_1px_var(--glass-foreground)] disabled:cursor-not-allowed disabled:bg-modal-active disabled:opacity-50';

const settings = cn(modalButton, 'px-5 font-medium');
const icon = cn(modalButton, 'size-10 rounded-[8px] p-0 active:scale-95');

const classes: Record<string, string> = {
  default: settings,
  settings,
  secondary: cn(modalButton, 'bg-modal-active px-5 font-medium hover:bg-modal'),
  icon,
  navigation: cn(
    modalButton,
    'relative bg-transparent px-5 py-2.5 shadow-none hover:bg-black/4 focus-visible:bg-transparent focus-visible:shadow-none active:bg-transparent active:shadow-none dark:hover:bg-white/6 [&_span]:text-[1.1em] [&_svg]:text-[1.2em]',
  ),
  collection:
    'flex h-10 cursor-pointer flex-row items-center justify-center gap-5 rounded-[12px] border border-[rgb(209_213_219/30%)] bg-white/10 px-3 py-px text-base text-white no-underline backdrop-blur-[16px] backdrop-saturate-180 transition-[background,transform,border,box-shadow] duration-200 hover:border-white/[12.5%] hover:bg-[rgb(17_25_40/20%)] focus-visible:bg-modal-active focus-visible:shadow-[0_0_0_2px_var(--glass-foreground)] focus-visible:outline-none active:scale-98 active:bg-modal-active active:shadow-[0_0_0_1px_var(--glass-foreground)] disabled:cursor-not-allowed disabled:bg-modal-active disabled:opacity-50',
  linkIconButton: icon,
  linkButton: settings,
};

const navigationActive = 'bg-black/6 hover:bg-black/6 dark:bg-white/10 dark:hover:bg-white/10';

const badgeClass = (active?: boolean) =>
  cn(
    'ms-[3px] inline-flex min-w-[18px] items-center justify-center rounded-[6px] px-[7px] py-[5px] text-[0.75em]! leading-none font-bold',
    active
      ? 'bg-black/10 text-black/85 dark:bg-white/15 dark:text-white'
      : 'bg-black/8 text-black/80 dark:bg-white/12 dark:text-white/90',
  );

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
  const className = cn(
    classes[type] ?? classes.default,
    iconPlacement === 'right' && 'flex-row-reverse',
    active && type === 'navigation' && navigationActive,
  );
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
      {badge ? <span className={badgeClass(active)}>{badge}</span> : null}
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
      {badge !== undefined && badge !== null && <span className={badgeClass(active)}>{badge}</span>}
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

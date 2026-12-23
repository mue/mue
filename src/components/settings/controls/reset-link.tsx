import { cn } from 'cn';
import { RefreshCwIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';

type LinkProps = { icon: ReactNode; label: string; onClick: () => void; className?: string };

export function ActionLink({ icon, label, onClick, className }: LinkProps) {
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        'flex cursor-pointer items-center gap-[5px] text-[0.75rem] font-medium tracking-[0.5px] text-brand uppercase outline-none hover:opacity-80 focus-visible:underline [&_svg]:text-[0.75rem]!',
        className,
      )}
    >
      {icon}
      {label}
    </span>
  );
}

export function ResetLink({ onReset, className }: { onReset: () => void; className?: string }) {
  const t = useT();

  return (
    <ActionLink
      icon={<RefreshCwIcon />}
      label={t('common.actions.reset')}
      onClick={onReset}
      className={className}
    />
  );
}

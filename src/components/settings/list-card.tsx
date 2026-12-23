import type { ReactNode } from 'react';

type Props = { icon: ReactNode; label: string; action: ReactNode; children: ReactNode };

export function ListCard({ icon, label, action, children }: Props) {
  return (
    <div className="flex flex-row items-center justify-between gap-3 in-data-compact:flex-col in-data-compact:items-stretch rounded-[12px] border border-solid border-white/3 bg-modal p-2.5 shadow-[0_0_0_1px_var(--modal-active)]">
      <div className="flex grow flex-row items-center gap-[25px] in-data-compact:gap-3">
        <div className="flex rounded-full in-data-compact:hidden bg-[linear-gradient(#fff,#ddd)] p-[15px] text-[25px] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]">
          {icon}
        </div>

        <div className="flex min-w-0 grow-3 flex-col">
          <span className="text-[13px] text-glass-muted">{label}</span>
          {children}
        </div>
      </div>

      <div className="flex flex-row flex-wrap items-center gap-[25px] in-data-compact:gap-3">
        {action}
      </div>
    </div>
  );
}

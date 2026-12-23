import { ChevronRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { subtitleStyle, titleStyle } from '@/components/classes';

type Props = {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  action?: ReactNode;
  children?: ReactNode;
};

export function Section({ title, subtitle, icon, onClick, action, children }: Props) {
  return (
    <div
      className="mt-5 flex cursor-pointer flex-row justify-between rounded-[12px] bg-modal p-[25px] in-data-compact:mt-3 in-data-compact:flex-wrap in-data-compact:gap-3 in-data-compact:p-3.5 shadow-[0_0_0_1px_var(--sidebar-border)] transition duration-500 hover:bg-modal-active [&_svg]:text-[20px]"
      role="presentation"
      onClick={onClick}
    >
      <button
        type="button"
        className="m-0 flex flex-row items-center gap-[25px] in-data-compact:gap-3 in-data-compact:[&_svg]:p-2.5! [&_svg]:shrink-0 [&_svg]:rounded-full [&_svg]:bg-[linear-gradient(#fff,#ddd)] [&_svg]:p-[15px] [&_svg]:shadow-[0_0_0_1px_var(--glass-ring)] dark:[&_svg]:bg-[linear-gradient(#0e1013,#322a2a)] cursor-pointer rounded-[12px] border-0 bg-transparent p-0 text-start text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-glass-foreground"
      >
        {icon}

        <span className="flex flex-col">
          <span className={titleStyle}>{title}</span>
          <span className={subtitleStyle}>{subtitle}</span>
        </span>
      </button>

      <div className="flex flex-row items-center gap-5">
        {action ?? (
          <>
            {children}
            <ChevronRightIcon className="in-data-compact:hidden" />
          </>
        )}
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { MdOutlineKeyboardArrowRight } from 'react-icons/md';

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
    <div className="moreSettings" role="presentation" onClick={onClick}>
      <button
        type="button"
        className="left m-0 cursor-pointer rounded-[12px] border-0 bg-transparent p-0 text-start text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-glass-foreground"
      >
        {icon}
        <span className="content">
          <span className="title">{title}</span>
          <span className="subtitle">{subtitle}</span>
        </span>
      </button>
      <div className="action">
        {action ?? (
          <>
            {children}
            <MdOutlineKeyboardArrowRight />
          </>
        )}
      </div>
    </div>
  );
}

export default Section;

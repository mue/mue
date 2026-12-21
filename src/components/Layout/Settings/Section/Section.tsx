import type { ReactNode } from 'react';
import { MdOutlineKeyboardArrowRight } from 'react-icons/md';

type Props = {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  children?: ReactNode;
};

export function Section({ title, subtitle, icon, onClick, children }: Props) {
  return (
    <div
      className="moreSettings"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onClick?.();
        }
      }}
    >
      <div className="left">
        {icon}
        <div className="content">
          <span className="title">{title}</span>
          <span className="subtitle">{subtitle}</span>
        </div>
      </div>
      <div className="action">
        {children}
        <MdOutlineKeyboardArrowRight />
      </div>
    </div>
  );
}

export default Section;

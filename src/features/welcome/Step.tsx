import type { ReactNode } from 'react';

type Props = { title: string; subtitle?: ReactNode; children?: ReactNode };

export function Step({ title, subtitle, children }: Props) {
  return (
    <div className="flex flex-col gap-5 p-[25px]">
      <span className="mainTitle">{title}</span>
      <span className="subtitle">{subtitle}</span>
      {children}
    </div>
  );
}

export const choice =
  'mb-2.5 flex cursor-pointer [font:inherit] flex-col place-content-center items-center rounded-[20px] border-3 border-solid border-modal-active bg-modal p-5 text-center text-glass-foreground transition-all duration-[330ms] hover:bg-modal-active [&_span]:text-[1rem] [&_svg]:text-[2.5em]';
export const chosen = 'bg-modal-active!';
export const standardButton =
  'flex h-10 cursor-pointer flex-row items-center justify-center gap-5 rounded-[12px] border-0 bg-modal text-[1rem] text-glass-foreground shadow-[0_0_0_1px_var(--glass-ring)] transition-[background,transform,box-shadow] duration-200 hover:bg-modal-active active:scale-[0.98] active:bg-modal-active active:shadow-[0_0_0_1px_var(--glass-foreground)]';

import { cn } from 'cn';
import { createContext, use, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = { title: ReactNode; description?: ReactNode; children?: ReactNode };

export const HeaderSlot = createContext<HTMLElement | null>(null);
export const TabsSlot = createContext<HTMLElement | null>(null);

export function useInEditorPanel() {
  return Boolean(use(HeaderSlot)?.closest('[data-compact]'));
}

export function Header({ title, description, children }: Props) {
  const slot = use(HeaderSlot);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1
          tabIndex={-1}
          className={cn(
            'm-0 leading-[1.2] font-bold text-foreground',
            slot
              ? 'text-[20px] tracking-[-0.02em] in-data-compact:truncate in-data-compact:text-[14px] in-data-compact:font-semibold in-data-compact:tracking-normal'
              : 'text-[28px] tracking-[-0.03em]',
          )}
        >
          {title}
        </h1>

        {!slot && description && (
          <div className="mt-1 text-[14px] text-muted-foreground">{description}</div>
        )}
      </div>

      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );

  if (!slot) {
    return header;
  }

  return (
    <>
      {createPortal(header, slot)}
      {description && <div className="text-[14px] text-muted-foreground">{description}</div>}
    </>
  );
}

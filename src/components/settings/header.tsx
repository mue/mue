import type { ReactNode } from 'react';

type Props = { title: ReactNode; description?: ReactNode; children?: ReactNode };

export function Header({ title, description, children }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <h1 className="m-0 text-[28px] leading-[1.2] font-bold tracking-[-0.03em] text-foreground">
          {title}
        </h1>

        {description && <div className="mt-1 text-[14px] text-muted-foreground">{description}</div>}
      </div>

      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

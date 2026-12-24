import type { ReactNode } from 'react';

export type Fact = { label: string; value: ReactNode };

export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[14px] leading-[1.4]">
      {facts.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="m-0 max-h-[6lh] overflow-y-auto text-foreground wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

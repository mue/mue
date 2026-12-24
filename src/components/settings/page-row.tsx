import type { ReactNode } from 'react';

import { Row } from '@/components/settings/row';

type Props = { title: string; value: ReactNode; onClick: () => void };

export function PageRow({ title, value, onClick }: Props) {
  return (
    <Row title={title} onClick={onClick}>
      <span className="pointer-events-none max-w-28 truncate text-[12px] text-muted-foreground">
        {value}
      </span>
    </Row>
  );
}

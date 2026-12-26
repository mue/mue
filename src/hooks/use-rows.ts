import { useRef } from 'react';
import { flushSync } from 'react-dom';

import { undoToast } from '@/lib/undo-toast';

type Options<Row> = {
  saved: Row[];
  read: () => Row[];
  blank: Row;
  isBlank: (row: Row) => boolean;
  save: (rows: Row[]) => void;
};

export function useRows<Row>({ saved, read, blank, isBlank, save }: Options<Row>) {
  const list = useRef<HTMLUListElement>(null);

  const last = saved.at(-1);
  const rows = last === undefined || !isBlank(last) ? [...saved, blank] : saved;

  const store = (next: Row[]) => {
    const end = next.findLastIndex((row) => !isBlank(row));

    save(next.slice(0, end + 1));
  };

  const focus = (row: number, cell = 0) => {
    list.current?.children[row]?.querySelectorAll<HTMLElement>('[data-cell]')[cell]?.focus();
  };

  const edit = (index: number, row: Row) => {
    store(rows.map((each, position) => (position === index ? row : each)));
  };

  const replace = (index: number, count: number, next: Row[]) => {
    flushSync(() => store(read().toSpliced(index, count, ...next)));
  };

  const remove = (index: number, message: string, onChange?: (row: Row, back: boolean) => void) => {
    const row = rows[index]!;

    replace(index, 1, []);
    onChange?.(row, false);
    focus(index);

    undoToast(message, () => {
      replace(index, 0, [row]);
      onChange?.(row, true);
      focus(index);
    });
  };

  return {
    list,
    rows,
    focus,
    edit,
    replace,
    remove,
    isLast: (index: number) => index >= saved.length,
  };
}

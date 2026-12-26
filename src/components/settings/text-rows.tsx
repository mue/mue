import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { Trash2Icon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { useT } from '@/lib/i18n';

export const cellStyles =
  'box-border w-full min-w-0 resize-none rounded-[8px] border-0 bg-transparent px-2.5 py-2 text-[14px] leading-5 text-foreground outline-none transition-colors duration-150 [font-family:inherit] placeholder:text-muted-foreground! hover:bg-secondary focus:bg-secondary focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none';

type CellProps = Omit<ComponentProps<'textarea'>, 'value'> & {
  value: string;
  onEnter: () => void;
};

const overlaid =
  'col-start-1 row-start-1 whitespace-pre-wrap wrap-anywhere [unicode-bidi:plaintext]';

export function TextCell({ value, placeholder, onEnter, ...props }: CellProps) {
  return (
    <div className="grid min-w-0 flex-1">
      <span aria-hidden className={cn(cellStyles, overlaid, 'invisible')}>
        {value || placeholder}{' '}
      </span>

      <textarea
        data-cell
        rows={1}
        value={value}
        placeholder={placeholder}
        className={cn(cellStyles, overlaid, 'h-full overflow-hidden')}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            onEnter();
          }
        }}
        {...props}
      />
    </div>
  );
}

type RowProps = { last: boolean; onRemove: () => void; className?: string; children: ReactNode };

export function TextRow({ last, onRemove, className, children }: RowProps) {
  const t = useT();

  return (
    <li
      className={cn(
        'flex items-center gap-1 p-1.5 in-data-compact:items-start max-md:items-start',
        className,
      )}
    >
      {children}

      <IconButton
        variant="ghost"
        size="sm"
        label={t('common.actions.remove')}
        onClick={onRemove}
        className={cn('shrink-0', last && 'invisible')}
      >
        <Trash2Icon />
      </IconButton>
    </li>
  );
}

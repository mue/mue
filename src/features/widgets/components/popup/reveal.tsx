import { cn } from 'cn';
import { useRef, type ComponentProps } from 'react';

import { useNearby } from '@/hooks/use-nearby';

import { useEditorRoute } from '@/features/widgets/editor/route';

type Props = { hover: boolean; shown?: boolean } & ComponentProps<'div'>;

export function Reveal({ hover, shown, className, ...props }: Props) {
  const { open: editing } = useEditorRoute();

  const frame = useRef<HTMLDivElement>(null);

  const hides = hover && !editing;
  const nearby = useNearby(frame, hides);

  return (
    <div
      ref={frame}
      className={cn(
        'transition-opacity duration-200 ease-linear has-focus-visible:opacity-100',
        hides && !nearby && !shown && 'opacity-0',
        className,
      )}
      {...props}
    />
  );
}

import { cn } from 'cn';
import { useRef, type ComponentProps } from 'react';

import { Hint } from '@/components/ui/hint';
import { useNearby } from '@/hooks/use-nearby';
import { useSetting } from '@/lib/settings';

import { useEditorRoute } from '@/features/widgets/editor/route';

export function useGlassButton(zoom: number) {
  const plain = useSetting('app.widgetStyle') === 'legacy';

  return {
    className: plain ? 'glass-button-plain' : 'glass-button',
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

type Props = { label: string; zoom: number; hover: boolean } & ComponentProps<'button'>;

export function ButtonWidget({ label, zoom, hover, ...props }: Props) {
  const button = useGlassButton(zoom);
  const { open: editing } = useEditorRoute();

  const frame = useRef<HTMLDivElement>(null);

  const hides = hover && !editing;
  const nearby = useNearby(frame, hides);

  return (
    <div
      ref={frame}
      className={cn(
        'transition-opacity duration-200 ease-linear has-focus-visible:opacity-100',
        hides && !nearby && 'opacity-0',
      )}
    >
      <Hint label={label}>
        <button
          type="button"
          aria-label={label}
          className={cn('navbarButton', button.className)}
          style={button.style}
          {...props}
        />
      </Hint>
    </div>
  );
}

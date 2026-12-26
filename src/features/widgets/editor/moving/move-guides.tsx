import { type Guide } from '@/features/widgets/api/geometry/snapping';
import type { Slot } from '@/features/widgets/editor/moving/use-move';

type Props = { guides: Guide[]; slot?: Slot | null };

export function MoveGuides({ guides, slot }: Props) {
  return (
    <>
      {guides.map(({ axis, at }) => (
        <div
          key={`${axis}${at}`}
          className={`pointer-events-none absolute z-4 bg-brand ${axis === 'x' ? 'inset-y-0 w-px' : 'inset-x-0 h-px'}`}
          style={axis === 'x' ? { left: at } : { top: at }}
        />
      ))}

      {slot && (
        <div
          className="pointer-events-none absolute top-0 left-0 z-4 rounded-full bg-brand"
          style={{
            width: slot.line.width,
            height: slot.line.height,
            translate: `${slot.line.x}px ${slot.line.y}px`,
          }}
        />
      )}
    </>
  );
}

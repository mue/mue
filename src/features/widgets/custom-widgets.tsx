import { cn } from 'cn';
import { useRawSetting } from '@/lib/settings';
import type { CustomWidget } from '@/features/widgets/custom-widget-list';

const corners: Record<string, string> = {
  'top-left': 'top-5 left-5',
  'top-right': 'top-5 right-5',
  'bottom-left': 'bottom-5 left-5',
  'bottom-right': 'right-5 bottom-5',
};

const parse = (raw: string | undefined): CustomWidget[] => {
  try {
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
};

export function CustomWidgets({ centered = false }: { centered?: boolean }) {
  const widgets = parse(useRawSetting('customWidgets')).filter(
    (widget) => (widget.position === 'center') === centered,
  );

  return widgets.map((widget) => (
    <div
      key={`${widget.key}-${widget.position}`}
      id={widget.id || widget.key}
      title={widget.name}
      className={cn(
        'overflow-hidden rounded-[12px] border-solid',
        centered
          ? 'custom-widget-centered mx-auto my-5 h-[400px] w-full max-w-[800px] bg-black/30'
          : `custom-widget-iframe custom-widget-${widget.position || 'top-right'} pointer-events-auto fixed -z-1 h-[400px] w-[300px] bg-black/50 ${corners[widget.position || 'top-right'] ?? ''}`,
        widget.renderAbove
          ? 'custom-widget-overlay z-100! border-2 border-white/15 shadow-[0_12px_48px_rgb(0_0_0/50%)]'
          : cn(
              'border border-white/10',
              centered
                ? 'shadow-[0_8px_32px_rgb(0_0_0/20%)]'
                : 'shadow-[0_8px_32px_rgb(0_0_0/30%)]',
            ),
      )}
    >
      <iframe
        src={widget.url}
        title={widget.name}
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        className="size-full border-0 bg-white"
      />
    </div>
  ));
}

export default CustomWidgets;

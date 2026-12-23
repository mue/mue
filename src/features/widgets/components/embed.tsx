import { cn } from 'cn';

import { useSetting } from '@/lib/settings';

export function Embed() {
  const name = useSetting('embed.name');
  const url = useSetting('embed.url');
  const elementId = useSetting('embed.elementId');
  const renderAbove = useSetting('embed.renderAbove');

  if (!url) {
    return null;
  }

  return (
    <div
      id={elementId || undefined}
      title={name}
      className={cn(
        'custom-widget-iframe size-full overflow-hidden rounded-[12px] border-solid bg-black/50',
        renderAbove
          ? 'custom-widget-overlay border-2 border-white/15 shadow-[0_12px_48px_rgb(0_0_0/50%)]'
          : 'border border-white/10 shadow-[0_8px_32px_rgb(0_0_0/30%)]',
      )}
    >
      <iframe
        src={url}
        title={name || url}
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        className="size-full border-0 bg-white"
      />
    </div>
  );
}

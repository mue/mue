import { buttonStyles } from '@mue/ui/button';
import { cn } from 'cn';

import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

function Refused({ url }: { url: string }) {
  const t = useT();
  const { setSetting } = useSettingActions();

  const site = new URL(url).hostname.replace(/^www\./, '');

  return (
    <div className="flex size-full flex-col items-center justify-center gap-1 overflow-auto bg-card p-4 text-center text-foreground">
      <strong className="text-[15px] font-semibold wrap-anywhere">
        {t('embed.widget.refused', { site })}
      </strong>

      <span className="text-[13px] text-muted-foreground">{t('embed.widget.refused_reason')}</span>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonStyles()}>
          {t('embed.widget.open')}
        </a>

        <button
          type="button"
          className={buttonStyles({ variant: 'ghost' })}
          onClick={() => setSetting('embed.refusedUrl', '')}
        >
          {t('embed.widget.show_anyway')}
        </button>
      </div>
    </div>
  );
}

export function Embed() {
  const name = useSetting('embed.name');
  const url = useSetting('embed.url');
  const refused = useSetting('embed.refusedUrl') === url;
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
      {refused ? (
        <Refused url={url} />
      ) : (
        <iframe
          src={url}
          title={name || url}
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          className="size-full border-0 bg-white"
        />
      )}
    </div>
  );
}

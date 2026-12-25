import { buttonStyles } from '@mue/ui/button';
import { cn } from 'cn';
import { GlobeIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { editorPath } from '@/features/widgets/editor/route';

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

function EmbedPreview() {
  return (
    <div className="glass flex h-[180px] w-[280px] flex-col overflow-hidden">
      <div className="flex h-8 items-center gap-1.5 bg-glass-foreground/10 px-3">
        {[1, 2, 3].map((dot) => (
          <i key={dot} className="size-2 rounded-full bg-glass-foreground/40" />
        ))}
      </div>

      <div className="grid flex-1 place-items-center text-[56px] text-glass-muted">
        <GlobeIcon strokeWidth={1.25} />
      </div>
    </div>
  );
}

function NoAddress() {
  const t = useT();
  const id = useWidgetScope();

  return (
    <button
      type="button"
      onClick={() => navigate(editorPath(id))}
      className="glass page-fade flex size-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-[14px] font-medium text-glass-foreground [font-family:inherit] focus-visible:ring-2 focus-visible:ring-glass-foreground"
    >
      <GlobeIcon aria-hidden className="text-[28px] text-glass-muted" />
      {t('embed.widget.no_address')}
    </button>
  );
}

export function Embed({ preview = false }: { preview?: boolean }) {
  return preview ? <EmbedPreview /> : <LiveEmbed />;
}

function LiveEmbed() {
  const name = useSetting('embed.name');
  const url = useSetting('embed.url');
  const refused = useSetting('embed.refusedUrl') === url;
  const elementId = useSetting('embed.elementId');
  const renderAbove = useSetting('embed.renderAbove');

  if (!url) {
    return <NoAddress />;
  }

  return (
    <div
      id={elementId || undefined}
      className={cn(
        'custom-widget-iframe page-fade size-full overflow-hidden rounded-[12px] border-solid bg-black/50',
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

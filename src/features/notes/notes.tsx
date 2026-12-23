import { CopyIcon, DownloadIcon } from 'lucide-react';

import { GlassAction } from '@/components/ui/glass-action';
import { GrowingTextarea } from '@/components/ui/growing-textarea';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { useNotes } from '@/features/notes/use-notes';
import { WidgetCard } from '@/features/widgets/components/widget-card';

export function Notes() {
  const t = useT();
  const name = useSetting('notes.name');
  const zoom = useSetting('notes.zoom');
  const { text, change, copy, download } = useNotes();

  const title = name || t('notes.settings.title');

  return (
    <WidgetCard
      title={title}
      zoom={zoom}
      className="notesContainer"
      actions={
        <>
          <GlassAction label={t('quote.widget.copy')} onClick={copy} disabled={!text}>
            <CopyIcon />
          </GlassAction>

          <GlassAction label={t('background.widget.download')} onClick={download} disabled={!text}>
            <DownloadIcon />
          </GlassAction>
        </>
      }
    >
      <GrowingTextarea
        aria-label={title}
        className="box-border block max-h-[50vh] w-full resize-none border-0 bg-transparent px-4 pt-1 pb-4 text-[14px] leading-relaxed text-glass-foreground placeholder:text-glass-muted"
        placeholder={t('notes.widget.placeholder')}
        value={text}
        onChange={(event) => change(event.target.value)}
        minRows={5}
      />
    </WidgetCard>
  );
}

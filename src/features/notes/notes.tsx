import {
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  StickyNoteIcon,
} from 'lucide-react';
import { lazy, Suspense, useState, type KeyboardEvent } from 'react';

import { GlassAction } from '@/components/ui/glass-action';
import { GrowingTextarea } from '@/components/ui/growing-textarea';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetSize, useZoom } from '@/lib/settings';

import { NoteList } from '@/features/notes/components/note-list';
import { useNotes } from '@/features/notes/use-notes';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';
import {
  ButtonPopup,
  PopupPin,
  useInPopup,
} from '@/features/widgets/components/popup/button-popup';

const NotePreview = lazy(() => import('@/features/notes/components/note-preview'));

type View = 'edit' | 'preview' | 'list';

function NotesCard() {
  const t = useT();
  const name = useSetting('notes.name');
  const zoom = useZoom('notes.zoom');
  const size = useWidgetSize();
  const inPopup = useInPopup();
  const { id, text, notes, change, copy, download, add, open, remove, togglePin } = useNotes();

  const [chosen, setView] = useState<View>('edit');
  const [focus, setFocus] = useState(false);

  const title = name || t('notes.settings.title');
  const view = chosen === 'preview' && !text ? 'edit' : chosen;
  const listing = view === 'list';

  const show = (next: View) => {
    setView(next);
    setFocus(true);
  };

  const create = () => {
    add();
    show('edit');
  };

  const togglePreview = () => show(view === 'preview' ? 'edit' : 'preview');

  const keyDown = (event: KeyboardEvent) => {
    if (!event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.code === 'KeyN') {
      event.preventDefault();
      create();
    } else if (event.code === 'KeyE' && !listing) {
      event.preventDefault();
      togglePreview();
    }
  };

  return (
    <WidgetCard
      type="notes"
      zoom={inPopup ? size : zoom}
      className="notesContainer"
      actions={
        <>
          <GlassAction label={t('notes.widget.new')} onClick={create}>
            <PlusIcon />
          </GlassAction>

          <GlassAction
            label={listing ? t('notes.widget.back') : t('notes.widget.list')}
            onClick={() => show(listing ? 'edit' : 'list')}
          >
            {listing ? <StickyNoteIcon /> : <ListIcon />}
          </GlassAction>

          {!listing && (
            <>
              <GlassAction
                label={view === 'preview' ? t('notes.widget.edit') : t('notes.widget.preview')}
                onClick={togglePreview}
                disabled={!text}
              >
                {view === 'preview' ? <PencilIcon /> : <EyeIcon />}
              </GlassAction>

              <GlassAction label={t('quote.widget.copy')} onClick={copy} disabled={!text}>
                <CopyIcon />
              </GlassAction>

              <GlassAction
                label={t('background.widget.download')}
                onClick={download}
                disabled={!text}
              >
                <DownloadIcon />
              </GlassAction>
            </>
          )}

          <PopupPin />
        </>
      }
    >
      <div onKeyDown={keyDown}>
        {listing && (
          <NoteList
            notes={notes}
            openId={id}
            onOpen={(note) => {
              open(note);
              show('edit');
            }}
            onPin={togglePin}
            onRemove={remove}
          />
        )}

        {view === 'preview' && (
          <Suspense>
            <NotePreview text={text} label={title} />
          </Suspense>
        )}

        {view === 'edit' && (
          <GrowingTextarea
            key={id}
            autoFocus={focus}
            aria-label={title}
            data-part="input"
            className="box-border block [unicode-bidi:plaintext] max-h-[50vh] w-full resize-none border-0 bg-transparent px-4 pt-1 pb-4 text-[14px] leading-relaxed text-glass-foreground placeholder:text-glass-muted"
            placeholder={t('notes.widget.placeholder')}
            value={text}
            onChange={(event) => change(event.target.value)}
            minRows={5}
          />
        )}
      </div>
    </WidgetCard>
  );
}

export function Notes() {
  const { setSetting } = useSettingActions();

  const show = useSetting('notes.show');
  const zoom = useSetting('notes.zoom');
  const pinned = useSetting('notes.keepOpen');
  const hidden = useSetting('notes.hover');

  if (show === 'page') {
    return <NotesCard />;
  }

  return (
    <ButtonPopup
      type="notes"
      icon={StickyNoteIcon}
      zoom={zoom}
      hidden={hidden}
      pinned={pinned}
      onPin={(next) => setSetting('notes.keepOpen', next)}
      focusOn="textarea"
      typing
    >
      <NotesCard />
    </ButtonPopup>
  );
}

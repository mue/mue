import { cn } from 'cn';
import { PinIcon, PinOffIcon, Trash2Icon } from 'lucide-react';

import { GlassAction } from '@/components/ui/glass-action';
import { useT } from '@/lib/i18n';

import { noteTitle } from '@/features/notes/api/notes';
import type { Note } from '@/features/notes/settings';

type Props = {
  notes: Note[];
  openId: string;
  onOpen: (note: Note) => void;
  onPin: (note: Note) => void;
  onRemove: (note: Note) => void;
};

export function NoteList({ notes, openId, onOpen, onPin, onRemove }: Props) {
  const t = useT();

  return (
    <ul className="m-0 max-h-[50vh] list-none overflow-y-auto px-2 pt-0 pb-2">
      {notes.map((note) => (
        <li
          key={note.id}
          className="group/note flex items-center rounded-(--radius-control) focus-within:bg-glass-foreground/5 hover:bg-glass-foreground/5"
        >
          <button
            type="button"
            aria-current={note.id === openId || undefined}
            onClick={() => onOpen(note)}
            className={cn(
              'h-8 min-w-0 flex-1 cursor-pointer truncate rounded-(--radius-control) border-0 bg-transparent px-2 text-start text-[14px] text-glass-foreground [font-family:inherit] focus-visible:ring-2 focus-visible:ring-glass-foreground',
              note.id === openId && 'font-semibold',
            )}
          >
            {noteTitle(note.text) || t('notes.widget.untitled')}
          </button>

          <GlassAction
            label={note.pinned ? t('notes.widget.unpin') : t('notes.widget.pin')}
            onClick={() => onPin(note)}
          >
            {note.pinned ? <PinOffIcon /> : <PinIcon />}
          </GlassAction>

          <GlassAction label={t('common.actions.remove')} onClick={() => onRemove(note)}>
            <Trash2Icon />
          </GlassAction>
        </li>
      ))}
    </ul>
  );
}

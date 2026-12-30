import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { undoToast } from '@/lib/undo-toast';
import { saveFile } from '@/utils/files/save-file';

import {
  addNote,
  clearNote,
  listNotes,
  openNote,
  removeNote,
  togglePinned,
} from '@/features/notes/api/notes';
import type { Note } from '@/features/notes/settings';
import { postEvent } from '@/features/stats/api/stats';

export function useNotes() {
  const t = useT();
  const scope = useWidgetScope();
  const id = useSetting('notes.id');
  const text = useSetting('notes.text');
  const pinned = useSetting('notes.pinned');
  const others = useSetting('notes.others');
  const { setSetting } = useSettingActions();

  const change = (next: string) => setSetting('notes.text', next);

  const copy = () => {
    postEvent('feature', 'Notes copied');
    navigator.clipboard.writeText(text);
    toast(t('toasts.notes_copied'));
  };

  const download = () => {
    postEvent('feature', 'Notes download');
    saveFile(text, t('notes.widget.export_filename'), 'text/plain');
  };

  const clear = () => {
    undoToast(t('toasts.notes_cleared'), clearNote(scope));
  };

  const remove = (note: Note) => {
    undoToast(t('notes.widget.deleted'), removeNote(note, scope));
  };

  return {
    id,
    text,
    notes: listNotes({ id, text, pinned }, others),
    change,
    copy,
    download,
    clear,
    remove,
    add: () => addNote(scope),
    open: (note: Note) => openNote(note, scope),
    togglePin: (note: Note) => togglePinned(note, scope),
  };
}

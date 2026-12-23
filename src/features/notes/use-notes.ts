import { toast } from 'sonner';

import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { saveFile } from '@/utils/save-file';

import { postEvent } from '@/features/stats/api/stats';

export function useNotes() {
  const t = useT();
  const text = useSetting('notes.text');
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
    change('');

    toast(t('toasts.notes_cleared'), {
      action: { label: t('widgets.editor.undo'), onClick: () => change(text) },
    });
  };

  return { text, change, copy, download, clear };
}

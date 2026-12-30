import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';

const UNDO_DURATION = 10_000;

export function undoToast(message: string, undo: () => void, id?: string) {
  toast(message, {
    id,
    duration: UNDO_DURATION,
    action: { label: t('widgets.editor.undo'), onClick: undo },
  });
}

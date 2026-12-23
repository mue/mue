import { toast } from 'sonner';

import { useT } from '@/lib/i18n';

import { postEvent } from '@/features/stats/api/stats';
import { addWidget, findWidget, removeWidget } from '@/features/widgets/api/items';
import type { WidgetType } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

export function useWidgetActions() {
  const t = useT();
  const nameOf = useWidgetNames();

  const add = (type: WidgetType) => {
    const id = addWidget(type);

    postEvent('setting', `${type}.enabled enabled`);
    return id;
  };

  const remove = (id: string) => {
    const type = findWidget(id)?.type;
    const name = nameOf(id);
    const undo = removeWidget(id);

    postEvent('setting', `${type}.enabled disabled`);

    toast(t('widgets.editor.removed', { name }), {
      action: { label: t('widgets.editor.undo'), onClick: undo },
    });
  };

  return { add, remove };
}

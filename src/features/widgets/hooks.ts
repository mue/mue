import { toast } from 'sonner';

import { useT } from '@/lib/i18n';

import { postEvent } from '@/features/stats/api/stats';
import {
  addWidget,
  addWorldClock,
  duplicateWidget,
  findWidget,
  isButton,
  isCard,
  removeWidget,
} from '@/features/widgets/api/items';
import { findSpace } from '@/features/widgets/editor/push';
import { useWidgetNames, type WidgetChoice } from '@/features/widgets/widget-types';

export function useWidgetActions() {
  const t = useT();
  const nameOf = useWidgetNames();

  const add = (type: WidgetChoice) => {
    const id = type === 'world_clock' ? addWorldClock() : addWidget(type);

    if (type === 'world_clock' || isCard(type) || isButton(type)) {
      findSpace(id);
    }

    postEvent('setting', `${type}.enabled enabled`);
    return id;
  };

  const duplicate = (id: string) => {
    const copy = duplicateWidget(id);

    if (copy) {
      findSpace(copy);
      postEvent('setting', `${findWidget(id)?.type} duplicated`);
    }

    return copy;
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

  return { add, duplicate, remove };
}

import { useT } from '@/lib/i18n';
import { undoToast } from '@/lib/undo-toast';

import { addRecipe } from '@/features/custom/api/packs';
import { postEvent } from '@/features/stats/api/stats';
import {
  addVariant,
  addWidget,
  duplicateWidget,
  findWidget,
  removeWidget,
} from '@/features/widgets/api/items';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { WIDGETS } from '@/features/widgets/registry/registry';
import { useWidgetNames, type WidgetChoice } from '@/features/widgets/registry/widget-types';

export function useWidgetActions() {
  const t = useT();
  const nameOf = useWidgetNames();

  const add = ({ id: choice, type, variant, recipe }: WidgetChoice) => {
    const id = recipe ? addRecipe(recipe) : variant ? addVariant(type, variant) : addWidget(type);

    if (variant || WIDGETS[type].kind) {
      findSpace(id);
    }

    postEvent('setting', `${recipe ? type : choice}.enabled enabled`);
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

    undoToast(t('widgets.editor.removed', { name }), undo);
  };

  return { add, duplicate, remove };
}

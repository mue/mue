import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useZoom } from '@/lib/settings';
import { setSetupDialog } from '@/lib/ui';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { Message, RecipeWidget, Surface } from '@/features/custom/components/recipe-widget';
import { useLibrary } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';

function Custom() {
  const t = useT();
  const { setSetting } = useSettingActions();
  const id = useSetting('custom.recipe');
  const options = useSetting('custom.options');
  const saved = useSetting('custom.saved');
  const card = useSetting('custom.card');
  const zoom = useZoom('custom.zoom');

  const pack = useLibrary((library) => findRecipePack(id, library));
  const recipe = recipeOf(pack);

  if (!pack || !recipe) {
    return (
      <Surface plain={card === 'plain'} title={t('custom.settings.title')} zoom={zoom}>
        <Message
          plain={card === 'plain'}
          text={t(pack ? 'custom.widget.broken' : 'custom.widget.not_added')}
          action={
            pack
              ? undefined
              : { label: t('custom.widget.get'), run: () => setSetupDialog({ kind: 'find', id }) }
          }
        />
      </Surface>
    );
  }

  return (
    <RecipeWidget
      key={id}
      recipe={recipe}
      title={packTitle(pack)}
      options={options}
      saved={saved}
      onSave={(next) => setSetting('custom.saved', next)}
      card={card}
      zoom={zoom}
    />
  );
}

export default Custom;

import { readOptions, sitesOf, type Recipe } from '@mue/widget-kit/recipe';
import { navigate } from 'wouter/use-hash-location';

import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { OptionRow } from '@/features/custom/components/option-row';
import { packId, useLibrary } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function useRecipePack() {
  const id = useSetting('custom.recipe');
  const pack = useLibrary((library) => findRecipePack(id, library));

  return { pack, recipe: recipeOf(pack) };
}

function OptionRows({ recipe }: { recipe: Recipe }) {
  const { setSetting } = useSettingActions();
  const values = readOptions(recipe, useSetting('custom.options'));

  return recipe.options?.map((option) => (
    <OptionRow
      key={`${option.key}:${JSON.stringify(values[option.key])}`}
      option={option}
      value={values[option.key]}
      onChange={(value) => {
        setSetting('custom.options', readOptions(recipe, { ...values, [option.key]: value }));
      }}
    />
  ));
}

function StyleRow() {
  const t = useT();
  const style = t('countdown.settings.style.title');

  return (
    <Row title={style}>
      <Segmented
        label={style}
        name="custom.card"
        options={[
          { value: 'auto', label: t('common.actions.default') },
          { value: 'glass', label: t('countdown.settings.style.options.card') },
          { value: 'plain', label: t('countdown.settings.style.options.plain') },
        ]}
      />
    </Row>
  );
}

export function CustomQuick() {
  const { recipe } = useRecipePack();

  return (
    <>
      {recipe && <OptionRows recipe={recipe} />}
      <StyleRow />
    </>
  );
}

export function CustomOptions() {
  const t = useT();
  const { pack, recipe } = useRecipePack();

  const sites = recipe ? sitesOf(recipe) : [];
  const name = t('embed.settings.name');

  return (
    <>
      <WidgetHeader />

      {recipe?.options?.length ? (
        <Group>
          <OptionRows recipe={recipe} />
        </Group>
      ) : null}

      <Group>
        <Row title={name}>
          <Text label={name} name="custom.name" placeholder={pack && packTitle(pack)} />
        </Row>

        <StyleRow />
        <ZoomRow name="custom.zoom" />
      </Group>

      <WidgetAppearance widget="custom" />

      {pack && (
        <Group>
          <Row
            title={t('custom.settings.about')}
            onClick={pack.sideload ? undefined : () => navigate(`/discover/item/${packId(pack)}`)}
            description={[
              pack.author && t('marketplace.by', { author: pack.author }),
              sites.length
                ? t('custom.settings.sites', { sites: sites.join(', ') })
                : t('custom.settings.no_sites'),
            ]
              .filter(Boolean)
              .join('. ')}
          />
        </Group>
      )}
    </>
  );
}

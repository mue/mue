import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n/translation-context';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { qualityItems } from '@/features/background/options/sections/items';

const background = 'modals.main.settings.sections.background';

export type Category = { name: string; count?: number };

type Props = { backgroundAPI: string; categories: Category[] | 'loading' | 'offline' };

export function APISettings({ backgroundAPI, categories }: Props) {
  const t = useT();

  return (
    <>
      <Row final={backgroundAPI === 'mue'}>
        <Content title={t(`${background}.api`)} subtitle={t(`${background}.api_subtitle`)} />
        <Action>
          {categories === 'loading' ? (
            <Dropdown
              label={t(`${background}.category`)}
              name="apiCategories"
              items={[
                { value: 'loading', text: t('modals.main.loading') },
                { value: 'loading', text: t('modals.main.loading') },
              ]}
            />
          ) : categories === 'offline' ? (
            <span className="text-[14px] text-glass-muted">
              {t(`${background}.categories_unavailable`)}
            </span>
          ) : (
            <ChipSelect
              label={t(`${background}.categories`)}
              options={categories}
              name="apiCategories"
              onChange={() => clearQueuesOnSettingChange('apiCategories')}
            />
          )}
          <Dropdown
            label={t(`${background}.source.quality.title`)}
            name="apiQuality"
            element=".other"
            items={qualityItems(t)}
            onChange={() => clearQueuesOnSettingChange('apiQuality')}
          />
        </Action>
      </Row>
      {backgroundAPI === 'unsplash' && (
        <Row final>
          <Content
            title={t(`${background}.unsplash.title`)}
            subtitle={t(`${background}.unsplash.subtitle`)}
          />
          <Action>
            <Text
              title={t(`${background}.unsplash.id`)}
              placeholder={t(`${background}.source.collection_placeholder`)}
              name="unsplashCollections"
              category="background"
              element="#backgroundImage"
              onChange={() => clearQueuesOnSettingChange('unsplashCollections')}
            />
          </Action>
        </Row>
      )}
    </>
  );
}

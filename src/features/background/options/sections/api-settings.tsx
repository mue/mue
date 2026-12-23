import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { qualityItems } from '@/features/background/options/sections/items';

export type Category = { name: string; count?: number };

type Props = { backgroundAPI: string; categories: Category[] | 'loading' | 'offline' };

export function APISettings({ backgroundAPI, categories }: Props) {
  const t = useT();

  return (
    <>
      <Row final={backgroundAPI === 'mue'}>
        <Content
          title={t('background.settings.api.title')}
          subtitle={t('background.settings.api.description')}
        />
        <Action>
          {categories === 'loading' ? (
            <Dropdown
              label={t('background.settings.categories')}
              name="apiCategories"
              items={[
                { value: 'loading', text: t('app.loading') },
                { value: 'loading', text: t('app.loading') },
              ]}
            />
          ) : categories === 'offline' ? (
            <span className="text-[14px] text-glass-muted">
              {t('background.settings.categories_unavailable')}
            </span>
          ) : (
            <ChipSelect
              label={t('background.settings.categories')}
              options={categories}
              name="apiCategories"
              onChange={() => clearQueuesOnSettingChange('apiCategories')}
            />
          )}
          <Dropdown
            label={t('background.settings.source.quality.title')}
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
            title={t('background.settings.unsplash.title')}
            subtitle={t('background.settings.unsplash.description')}
          />
          <Action>
            <Text
              title={t('background.settings.unsplash.collection_id')}
              placeholder={t('background.settings.source.collection_placeholder')}
              name="unsplashCollections"
              element="#backgroundImage"
              onChange={() => clearQueuesOnSettingChange('unsplashCollections')}
            />
          </Action>
        </Row>
      )}
    </>
  );
}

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
          title={t('modals.main.settings.sections.background.api')}
          subtitle={t('modals.main.settings.sections.background.api_subtitle')}
        />
        <Action>
          {categories === 'loading' ? (
            <Dropdown
              label={t('modals.main.settings.sections.background.categories')}
              name="apiCategories"
              items={[
                { value: 'loading', text: t('modals.main.loading') },
                { value: 'loading', text: t('modals.main.loading') },
              ]}
            />
          ) : categories === 'offline' ? (
            <span className="text-[14px] text-glass-muted">
              {t('modals.main.settings.sections.background.categories_unavailable')}
            </span>
          ) : (
            <ChipSelect
              label={t('modals.main.settings.sections.background.categories')}
              options={categories}
              name="apiCategories"
              onChange={() => clearQueuesOnSettingChange('apiCategories')}
            />
          )}
          <Dropdown
            label={t('modals.main.settings.sections.background.source.quality.title')}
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
            title={t('modals.main.settings.sections.background.unsplash.title')}
            subtitle={t('modals.main.settings.sections.background.unsplash.subtitle')}
          />
          <Action>
            <Text
              title={t('modals.main.settings.sections.background.unsplash.id')}
              placeholder={t(
                'modals.main.settings.sections.background.source.collection_placeholder',
              )}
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

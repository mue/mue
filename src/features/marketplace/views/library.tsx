import type { ComponentProps } from 'react';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { useT } from '@/lib/i18n/translation-context';
import { Added } from '@/features/marketplace/views/added';

type Props = Pick<ComponentProps<typeof Tabs>, 'currentTab' | 'onSectionChange'>;

export function Library({ currentTab, onSectionChange }: Props) {
  const t = useT();

  return (
    <Tabs currentTab={currentTab} onSectionChange={onSectionChange}>
      <TabPanel label={t('modals.main.addons.added')} name="added">
        <Added />
      </TabPanel>
      <TabPanel label={t('modals.main.addons.create.title')} name="create" />
    </Tabs>
  );
}

export default Library;

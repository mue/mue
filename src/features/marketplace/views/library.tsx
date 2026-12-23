import type { ComponentProps } from 'react';

import { useT } from '@/lib/i18n';

import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { Added } from '@/features/marketplace/views/added';

type Props = Pick<ComponentProps<typeof Tabs>, 'currentTab' | 'onSectionChange'>;

function Library({ currentTab, onSectionChange }: Props) {
  const t = useT();

  return (
    <Tabs currentTab={currentTab} onSectionChange={onSectionChange}>
      <TabPanel label={t('marketplace.library.added')} name="added">
        <Added />
      </TabPanel>

      <TabPanel label={t('marketplace.library.create')} name="create" />
    </Tabs>
  );
}

export default Library;

import type { ComponentProps } from 'react';

import { useT } from '@/lib/i18n';

import { Page } from '@/features/main-modal/components/page';
import { TabPanel, Tabs } from '@/features/main-modal/components/tabs';
import { Added } from '@/features/marketplace/views/added';

type Props = Pick<ComponentProps<typeof Tabs>, 'currentTab' | 'onSectionChange'>;

function Library({ currentTab, onSectionChange }: Props) {
  const t = useT();

  return (
    <Tabs currentTab={currentTab} onSectionChange={onSectionChange}>
      <TabPanel label={t('marketplace.library.added')} name="added">
        <Page className="mx-auto box-border flex min-h-full w-full shrink-0 max-w-[1100px] flex-col gap-6">
          <Added />
        </Page>
      </TabPanel>

      <TabPanel label={t('marketplace.library.create')} name="create" />
    </Tabs>
  );
}

export default Library;

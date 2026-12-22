import type { ComponentProps } from 'react';
import { TabPanel, Tabs } from 'components/Elements/MainModal/backend/Tabs';
import { useT } from 'contexts';
import { Added } from 'features/marketplace/views/Added';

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

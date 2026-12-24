import { PencilIcon, Trash2Icon } from 'lucide-react';

import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { SmartIcon } from '@/components/ui/smart-icon';
import { useT } from '@/lib/i18n';

type Item = { key: string; name: string; url: string; icon?: string };

type Props = {
  item: Item;
  startEditLink: (item: Item) => void;
  deleteLink: (key: string) => void;
};

export function QuickLink({ item, startEditLink, deleteLink }: Props) {
  const t = useT();

  return (
    <Row icon={<SmartIcon item={item} size={22} />} title={item.name} description={item.url}>
      <Button
        type="icon"
        onClick={() => startEditLink(item)}
        icon={<PencilIcon />}
        tooltipTitle={t('common.actions.edit')}
      />

      <Button
        type="icon"
        onClick={() => deleteLink(item.key)}
        icon={<Trash2Icon />}
        tooltipTitle={t('common.actions.remove')}
      />
    </Row>
  );
}

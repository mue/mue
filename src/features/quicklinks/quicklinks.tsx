import { useSetting } from '@/lib/settings';

import { LinkList } from '@/features/quicklinks/components/link-list';
import { LinksPopup } from '@/features/quicklinks/components/links-popup';

export function QuickLinks() {
  const show = useSetting('quicklinks.show');

  return show === 'button' ? <LinksPopup /> : <LinkList />;
}

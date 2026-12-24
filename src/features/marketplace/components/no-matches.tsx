import { SearchIcon } from 'lucide-react';

import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

export function NoMatches({ query }: { query: string }) {
  const t = useT();
  const typed = query.trim();

  return (
    <EmptyState
      role="status"
      icon={<SearchIcon />}
      title={
        typed
          ? t('marketplace.shelf.no_matches', { query: typed })
          : t('marketplace.library.no_results.title')
      }
      description={t('marketplace.library.no_results.description')}
    />
  );
}

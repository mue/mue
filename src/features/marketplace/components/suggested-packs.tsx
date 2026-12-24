import { CompassIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { cardGrid } from '@/components/classes';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { matchesText } from '@/utils/matches-text';

import { Items } from '@/features/marketplace/components/items';
import { NoMatches } from '@/features/marketplace/components/no-matches';
import { PackSkeletons } from '@/features/marketplace/components/pack-skeletons';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useSuggestedPacks } from '@/features/marketplace/hooks/use-suggested-packs';
import { packName } from '@/features/marketplace/library';

const SHOWN = 8;

export function SuggestedPacks({ category }: { category: 'quote_packs' | 'photo_packs' }) {
  const t = useT();
  const addPack = useAddPack();

  const [query, setQuery] = useState('');

  const typed = query.trim() !== '';
  const { packs, loading, searching } = useSuggestedPacks(category, typed);

  if (!packs.length && !loading) {
    return null;
  }

  const found = typed
    ? packs.filter((item) => matchesText(query, packName(item), item.author))
    : packs.slice(0, SHOWN);

  return (
    <>
      <Group
        title={t(`marketplace.shelf.${category}`)}
        description={t('marketplace.shelf.title')}
        action={
          <div className="flex w-60 max-w-full">
            <SearchInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('marketplace.shelf.search_packs')}
            />
          </div>
        }
      />

      {loading || (searching && found.length === 0) ? (
        <PackSkeletons count={loading ? SHOWN : SHOWN / 2} className={cardGrid} />
      ) : (
        <Items
          items={found}
          onOpen={(item) => setSetupDialog({ kind: 'pack', item })}
          onInstall={addPack}
        />
      )}

      {typed && !searching && found.length === 0 && <NoMatches query={query} />}

      <div className="flex justify-center">
        <Button
          icon={<CompassIcon />}
          onClick={() => navigate(`/discover/${category}`)}
          label={t('marketplace.library.get_some')}
        />
      </div>
    </>
  );
}

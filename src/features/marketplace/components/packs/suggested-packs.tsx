import { CompassIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { cardGrid } from '@/components/classes';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { matchesText } from '@/utils/values/matches-text';

import { Items } from '@/features/marketplace/components/items/items';
import { PackSkeletons } from '@/features/marketplace/components/packs/pack-skeletons';
import { useAddPack } from '@/features/marketplace/hooks/use-add-pack';
import { useSuggestedPacks } from '@/features/marketplace/hooks/use-suggested-packs';
import { packId, packName, useInstalled } from '@/features/marketplace/library';
import { packPath } from '@/features/marketplace/pack-path';

const SHOWN = 8;
const CHOOSABLE = ['mue', 'unsplash'];

export function SuggestedPacks({ category }: { category: 'quote_packs' | 'photo_packs' }) {
  const t = useT();
  const addPack = useAddPack();

  const installed = useInstalled();

  const [query, setQuery] = useState('');

  const typed = query.trim() !== '';
  const { packs, loading, searching } = useSuggestedPacks(category, typed);

  if (!packs.length && !loading) {
    return null;
  }

  const choosable = installed.filter(({ type, api_provider }) => {
    return (
      category === 'photo_packs' && type === 'photos' && CHOOSABLE.includes(api_provider ?? '')
    );
  });

  const found = typed
    ? packs.filter((item) =>
        matchesText(query, packName(item), item.author, item.search_text, item.keywords?.join(' ')),
      )
    : packs.slice(0, SHOWN);

  return (
    <>
      <Group
        title={t(`marketplace.shelf.${category}`)}
        action={
          <div className="flex max-w-full flex-1 justify-end gap-2">
            <div className="flex min-w-0 flex-1 basis-40 sm:max-w-60">
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('marketplace.shelf.search_packs')}
              />
            </div>

            <Button
              icon={<CompassIcon />}
              onClick={() => navigate(`/discover/${category}`)}
              label={t('app.tabs.discover')}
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

      {typed && !searching && found.length === 0 && (
        <div className="-mt-3 flex flex-wrap items-center gap-2">
          <p role="status" className="m-0 me-auto text-[14px] font-medium text-foreground">
            {t('marketplace.shelf.no_matches', { query: query.trim() })}
          </p>

          {choosable.map((item) => (
            <Button
              key={packId(item)}
              onClick={() => navigate(packPath('/settings/background/source', packId(item)))}
              label={t('marketplace.shelf.choose_in', { name: packName(item) })}
            />
          ))}
        </div>
      )}
    </>
  );
}

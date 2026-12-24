import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { PlusIcon, QuoteIcon, Trash2Icon } from 'lucide-react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { field } from '@/components/classes';
import { Textarea } from '@/components/settings/controls/textarea';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { uninstallWithUndo } from '@/features/marketplace/api/uninstall';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { editShownQuote } from '@/features/quote/api/quote-loader';
import { QuoteSourceDropdown, useQuotePacks } from '@/features/quote/options/quote-controls';
import type { CustomQuote } from '@/features/quote/settings';
import { postEvent } from '@/features/stats/api/stats';

const BLANK: CustomQuote = { quote: '', author: '' };

function CustomQuotes() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const saved = useSetting('quote.custom');

  const list = useRef<HTMLDivElement>(null);

  const quotes = saved.length > 0 ? saved : [BLANK];

  const save = (next: CustomQuote[]) => setSetting('quote.custom', next);

  const focus = (index: number) => {
    list.current?.querySelectorAll('textarea')[index]?.focus();
  };

  const edit = (index: number, changes: Partial<CustomQuote>) => {
    const previous = quotes[index]!;
    const next = { ...previous, ...changes };

    save(quotes.map((quote, position) => (position === index ? next : quote)));
    editShownQuote(scope, previous, next);
  };

  const add = () => {
    const blank = quotes.findIndex(({ quote }) => !quote.trim());

    if (blank === -1) {
      flushSync(() => save([...quotes, BLANK]));
    }

    focus(blank === -1 ? quotes.length : blank);
  };

  const remove = (index: number) => {
    const removed = quotes[index]!;

    flushSync(() => save(quotes.filter((_, position) => position !== index)));
    editShownQuote(scope, removed, BLANK);
    focus(Math.min(index, quotes.length - 2));
  };

  return (
    <div ref={list}>
      <Group>
        {quotes.map((quote, index) => (
          <div key={index} className="flex items-start gap-1 py-3 ps-4 pe-2">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Textarea
                value={quote.quote}
                aria-label={t('quote.settings.title')}
                placeholder={t('quote.settings.title')}
                onChange={(event) => edit(index, { quote: event.target.value })}
                minRows={2}
              />

              <input
                type="text"
                value={quote.author}
                aria-label={t('quote.settings.author')}
                placeholder={t('quote.settings.author')}
                onChange={(event) => edit(index, { author: event.target.value })}
                className={cn(field, 'w-full')}
              />
            </div>

            <IconButton
              variant="ghost"
              size="sm"
              label={t('common.actions.remove')}
              onClick={() => remove(index)}
              className={quotes.length > 1 ? undefined : 'invisible'}
            >
              <Trash2Icon />
            </IconButton>
          </div>
        ))}

        <div className="flex p-3">
          <Button onClick={add} icon={<PlusIcon />} label={t('quote.settings.add')} />
        </div>
      </Group>
    </div>
  );
}

function QuotePacks() {
  const t = useT();
  const quotePacks = useQuotePacks();
  const offline = useOffline();

  const removePack = (pack: MarketplaceItem) => {
    uninstallWithUndo(pack);
    postEvent('marketplace-item', `${pack.name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
  };

  return (
    <>
      {quotePacks.length > 0 ? (
        <Items
          items={quotePacks}
          onOpen={(pack) => {
            navigate(`/discover/item/${pack.id || pack.name}`);
            postEvent('marketplace', 'ItemPage viewed');
          }}
          onUninstall={removePack}
        />
      ) : (
        <Group>
          <EmptyState
            icon={<QuoteIcon />}
            title={t('quote.settings.no_packs.title')}
            description={t(
              offline ? 'marketplace.offline.description' : 'quote.settings.no_packs.description',
            )}
          />
        </Group>
      )}

      <SuggestedPacks category="quote_packs" />
    </>
  );
}

export function QuoteSource() {
  const t = useT();
  const quoteType = useSetting('quote.type');

  return (
    <>
      <Header
        title={t(
          quoteType === 'custom' ? 'quote.settings.custom.title' : 'quote.settings.installed_packs',
        )}
      />

      <Group>
        <Row title={t('background.settings.source.title')}>
          <QuoteSourceDropdown />
        </Row>
      </Group>

      {quoteType === 'custom' && <CustomQuotes />}
      {quoteType === 'quote_pack' && <QuotePacks />}
    </>
  );
}

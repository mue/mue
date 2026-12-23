import { cn } from 'cn';
import { CompassIcon, PlusIcon, QuoteIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';

import { field } from '@/components/classes';
import { Textarea } from '@/components/settings/controls/textarea';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { requestNewQuote } from '@/lib/ui';

import { uninstall } from '@/features/marketplace/api/uninstall';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import { editShownQuote } from '@/features/quote/api/quote-loader';
import { QuoteSourceDropdown, useQuotePacks } from '@/features/quote/options/quote-controls';
import type { CustomQuote } from '@/features/quote/settings';
import { postEvent } from '@/features/stats/api/stats';

const defaultPack = '0c8a5bdebd13';

function CustomQuotes() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const customQuotes = useSetting('quote.custom');

  const saveQuotes = (quotes: CustomQuote[]) => setSetting('quote.custom', quotes);

  const editQuote = (index: number, previous: CustomQuote, changes: Partial<CustomQuote>) => {
    const next = { ...previous, ...changes };

    saveQuotes(customQuotes.map((quote, position) => (position === index ? next : quote)));
    editShownQuote(scope, previous, next);
  };

  const resizeQuotes = (quotes: CustomQuote[]) => {
    saveQuotes(quotes);
    requestNewQuote();
  };

  const addQuote = () => resizeQuotes([...customQuotes, { quote: '', author: '' }]);

  return (
    <Group
      title={t('quote.settings.custom.title')}
      description={t('quote.settings.custom.description')}
      action={<Button onClick={addQuote} icon={<PlusIcon />} label={t('quote.settings.add')} />}
    >
      {customQuotes.length === 0 ? (
        <EmptyState
          icon={<QuoteIcon />}
          title={t('quote.settings.empty')}
          description={t('message.settings.empty.description')}
        />
      ) : (
        customQuotes.map((quote, index) => (
          <div key={index} className="flex items-start gap-2 p-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Textarea
                value={quote.quote}
                aria-label={t('quote.settings.title')}
                placeholder={t('quote.settings.title')}
                onChange={(event) => editQuote(index, quote, { quote: event.target.value })}
                minRows={2}
              />

              <input
                type="text"
                value={quote.author}
                aria-label={t('quote.settings.author')}
                placeholder={t('quote.settings.author')}
                onChange={(event) => editQuote(index, quote, { author: event.target.value })}
                className={cn(field, 'w-full')}
              />
            </div>

            <Button
              type="icon"
              onClick={() => resizeQuotes(customQuotes.filter((_, position) => position !== index))}
              icon={<Trash2Icon />}
              tooltipTitle={t('common.actions.remove')}
            />
          </div>
        ))
      )}
    </Group>
  );
}

function QuotePacks() {
  const t = useT();
  const quotePacks = useQuotePacks();

  const totalQuotes = quotePacks.reduce((total, pack) => total + (pack.quotes?.length || 0), 0);

  const removePack = (type: string, name: string) => {
    if (
      quotePacks.length === 1 &&
      (quotePacks[0]?.id === defaultPack || quotePacks[0]?.name === name)
    ) {
      toast(t('toasts.last_quote_pack'));
      return;
    }

    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    postEvent('marketplace-item', `${name} uninstalled`);
    postEvent('marketplace', 'Uninstall');
  };

  if (quotePacks.length === 0) {
    return null;
  }

  return (
    <>
      <Group
        title={t('quote.settings.installed_packs')}
        description={`${t('background.settings.source.pack_count', { count: quotePacks.length })} • ${t('quote.settings.quote_count', { count: totalQuotes })}`}
        action={
          <Button
            onClick={() => navigate('/discover/quote_packs')}
            icon={<CompassIcon />}
            label={t('quote.settings.get_more')}
          />
        }
      />

      <Items
        items={quotePacks}
        onOpen={(pack) => {
          navigate(`/discover/item/${pack.id || pack.name}`);
          postEvent('marketplace', 'ItemPage viewed');
        }}
        onUninstall={removePack}
      />

      <SuggestedPacks category="quote_packs" />
    </>
  );
}

export function QuoteSource() {
  const t = useT();
  const quoteType = useSetting('quote.type');

  return (
    <>
      <Header title={t('background.settings.source.title')} />

      <Group>
        <Row
          title={t('background.settings.source.title')}
          description={t('quote.settings.source.description')}
        >
          <QuoteSourceDropdown />
        </Row>
      </Group>

      {quoteType === 'custom' && <CustomQuotes />}
      {quoteType === 'quote_pack' && <QuotePacks />}
    </>
  );
}

import { MdAdd, MdCancel, MdExplore, MdOutlineFormatQuote } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/settings/controls/textarea';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import { setSetting, useSetting } from '@/lib/settings';
import type { CustomQuote } from '@/features/quote/settings';
import { requestNewQuote, showReminder } from '@/lib/ui';
import { uninstall } from '@/features/marketplace/api/uninstall';
import { QuoteSourceDropdown, useQuotePacks } from '@/features/quote/options/quote-controls';

const defaultPack = '0c8a5bdebd13';
const field =
  'box-border w-full rounded-[8px] border border-solid border-black/10 bg-background text-glass-foreground outline-none transition-all duration-200 placeholder:text-glass-muted placeholder:opacity-50 focus:border-[#ff5c25] dark:border-white/10';

function AddQuoteButton({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <Button type="settings" onClick={onClick} icon={<MdAdd />} label={t('quote.settings.add')} />
  );
}

function CustomQuotes() {
  const t = useT();
  const customQuotes = useSetting('quote.custom');

  const saveQuotes = (quotes: CustomQuote[]) => setSetting('quote.custom', quotes);

  const editQuote = (index: number, changes: Partial<CustomQuote>) => {
    saveQuotes(
      customQuotes.map((quote, position) =>
        position === index ? { ...quote, ...changes } : quote,
      ),
    );
    showReminder();
  };

  const resizeQuotes = (quotes: CustomQuote[]) => {
    saveQuotes(quotes);
    requestNewQuote();
  };

  const addQuote = () => resizeQuotes([...customQuotes, { quote: '', author: '' }]);

  return (
    <>
      <Row final>
        <Content
          title={t('quote.settings.custom.title')}
          subtitle={t('quote.settings.custom.description')}
        />
        <Action>
          <AddQuoteButton onClick={addQuote} />
        </Action>
      </Row>
      {customQuotes.length !== 0 ? (
        <div className="flex flex-col gap-4 pb-5">
          {customQuotes.map((quote, index) => (
            <div
              key={index}
              className="group relative rounded-[12px] border border-solid border-black/10 bg-modal-secondary p-5 transition-all duration-200 dark:border-white/10"
            >
              <div className="flex w-full flex-col gap-5 pe-[50px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[0.75rem] font-semibold tracking-[0.8px] text-glass-foreground uppercase opacity-70">
                    <MdOutlineFormatQuote className="text-[1rem] opacity-60" />
                    {t('quote.settings.title')}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      resizeQuotes(customQuotes.filter((_, position) => position !== index))
                    }
                    aria-label={t('common.actions.remove')}
                    className="flex cursor-pointer items-center justify-center rounded-[8px] border border-solid border-black/10 bg-modal-active p-2 text-[1.2rem] text-glass-foreground opacity-70 transition-all duration-200 group-hover:opacity-100 hover:scale-105 hover:border-[rgb(255_100_100/30%)] hover:bg-[rgb(255_100_100/15%)] hover:text-[rgb(255_100_100/90%)] active:scale-95 dark:border-white/10"
                  >
                    <MdCancel />
                  </button>
                </div>
                <div className="flex w-full flex-col gap-2">
                  <Textarea
                    value={quote.quote}
                    placeholder={t('quote.settings.title')}
                    onChange={(event) => editQuote(index, { quote: event.target.value })}
                    minRows={3}
                    className={`${field} min-h-20 resize-y! rounded-[8px]! border-black/10! bg-background! px-3.5! py-3! text-[1rem]! leading-[1.6]! focus:border-[#ff5c25]! dark:border-white/10!`}
                  />
                </div>
                <div className="flex w-full flex-col gap-2">
                  <label className="block text-[16px] text-glass-foreground">
                    {t('quote.settings.author')}
                  </label>
                  <input
                    type="text"
                    value={quote.author}
                    placeholder={t('quote.settings.author')}
                    onChange={(event) => editQuote(index, { author: event.target.value })}
                    className={`${field} px-3.5 py-2.5 font-[inherit] text-[0.95rem]`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-4 px-5 py-[60px] text-center">
          <MdOutlineFormatQuote className="mb-2 text-[4rem] text-glass-muted opacity-30" />
          <span className="text-[1.25rem] font-semibold text-glass-foreground">
            {t('quote.settings.empty')}
          </span>
          <span className="mb-2 max-w-[400px] text-[0.95rem] text-glass-muted">
            {t('message.settings.empty.description')}
          </span>
          <AddQuoteButton onClick={addQuote} />
        </div>
      )}
    </>
  );
}

function QuotePacks() {
  const t = useT();
  const navigate = useNavigate();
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

  if (quotePacks.length === 0) return null;

  return (
    <>
      <Row final>
        <Content
          title={t('quote.settings.installed_packs')}
          subtitle={`${t('background.settings.source.pack_count', { count: quotePacks.length })} • ${t('quote.settings.quote_count', { count: totalQuotes })}`}
        />
        <Action>
          <Button
            type="settings"
            onClick={() => navigate('/discover/quote_packs')}
            icon={<MdExplore />}
            label={t('quote.settings.get_more')}
          />
        </Action>
      </Row>
      <Items
        items={quotePacks}
        isAdded
        filter=""
        toggleFunction={(pack) => {
          navigate(`/discover/item/${pack.id || pack.name}`);
          postEvent('marketplace', 'ItemPage viewed');
        }}
        onUninstall={removePack}
        onTogglePack={() => {}}
        viewType="grid"
        showChips={false}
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
      <Header
        title={t('quote.settings.title')}
        secondaryTitle={t('background.settings.source.title')}
        report={false}
      />
      <Row final>
        <Content
          title={t('background.settings.source.title')}
          subtitle={t('quote.settings.source.description')}
        />
        <Action>
          <QuoteSourceDropdown />
        </Action>
      </Row>
      {quoteType === 'custom' && <CustomQuotes />}
      {quoteType === 'quote_pack' && <QuotePacks />}
    </>
  );
}

import { useEffect } from 'react';
import {
  MdAdd,
  MdCancel,
  MdExplore,
  MdOutlineFormatQuote,
  MdPalette,
  MdRefresh,
  MdSource,
} from 'react-icons/md';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Textarea } from '@/components/settings/controls/textarea';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { PreferencesWrapper } from '@/components/settings/preferences-wrapper';
import { Section } from '@/components/settings/section';
import googleFonts from '@/config/google-fonts.json';
import { postEvent } from '@/features/stats/api/stats';
import { useT } from '@/lib/i18n';
import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import {
  getRawSetting,
  removeRawSetting,
  setRawSetting,
  useRawSetting,
  useSetting,
} from '@/lib/settings';
import { FREQUENCY_OPTIONS } from '@/lib/frequency-manager';
import { uninstall } from '@/features/marketplace/api/uninstall';

type Pack = { id?: string; name: string; type: string; quotes?: unknown[] };

type CustomQuote = { quote: string; author: string };

const defaultPack = '0c8a5bdebd13';
const field =
  'box-border w-full rounded-[8px] border border-solid border-black/10 bg-background text-glass-foreground outline-none transition-all duration-200 placeholder:text-glass-muted placeholder:opacity-50 focus:border-[#ff5c25] dark:border-white/10';

const parseQuotes = (raw: string | undefined): CustomQuote[] => {
  try {
    return JSON.parse(raw || '[]') || [];
  } catch {
    return [];
  }
};

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

export function QuoteOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const quoteType = useSetting('quoteType');
  const authorDetails = useSetting('authorDetails');
  const quotePacksAvailable = useRawSetting('quote_packs');
  const customQuotes = parseQuotes(useRawSetting('customQuote'));
  const installed = useSetting('installed') as Pack[];
  const quotePacks = (Array.isArray(installed) ? installed : []).filter(
    (item) => item.type === 'quotes',
  );

  useEffect(() => {
    removeRawSetting('quoteQueue');
    removeRawSetting('currentQuote');
  }, [quoteType]);

  const saveQuotes = (quotes: CustomQuote[]) =>
    setRawSetting('customQuote', JSON.stringify(quotes));

  const editQuote = (index: number, changes: Partial<CustomQuote>) => {
    saveQuotes(
      customQuotes.map((quote, position) =>
        position === index ? { ...quote, ...changes } : quote,
      ),
    );
    setRawSetting('showReminder', 'true');
  };

  const resizeQuotes = (quotes: CustomQuote[]) => {
    saveQuotes(quotes);
    removeRawSetting('quoteQueue');
    removeRawSetting('currentQuote');
  };

  const addQuote = () => resizeQuotes([...customQuotes, { quote: '', author: '' }]);

  const resetAppearance = () => {
    removeRawSetting('quoteFont');
    removeRawSetting('quoteFontStyle');
    setRawSetting('quoteFontWeight', '700');
    setRawSetting('quoteColor', '#ffffff');
    toast(t('toasts.reset'));
  };

  const resetButton = (stop: boolean) => (
    <Button
      type="settings"
      onClick={(event) => {
        if (stop) event.stopPropagation();
        resetAppearance();
      }}
      icon={<MdRefresh />}
      label={t('common.actions.reset')}
    />
  );

  const addButton = (
    <Button type="settings" onClick={addQuote} icon={<MdAdd />} label={t('quote.settings.add')} />
  );

  const sourceDropdown = (
    <Dropdown
      name="quoteType"
      label={t('background.settings.type.title')}
      items={[
        ...(quotePacksAvailable ? [{ value: 'quote_pack', text: t('marketplace.title') }] : []),
        { value: 'custom', text: t('quote.settings.custom.title') },
      ]}
    />
  );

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
    window.dispatchEvent(new Event('installedAddonsChanged'));
  };

  if (currentSubSection === 'source') {
    const totalQuotes = quotePacks.reduce((total, pack) => total + (pack.quotes?.length || 0), 0);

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
          <Action>{sourceDropdown}</Action>
        </Row>
        {quoteType === 'custom' && (
          <>
            <Row final>
              <Content
                title={t('quote.settings.custom.title')}
                subtitle={t('quote.settings.custom.description')}
              />
              <Action>{addButton}</Action>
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
                {addButton}
              </div>
            )}
          </>
        )}
        {quoteType === 'quote_pack' && quotePacks.length > 0 && (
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
        )}
      </>
    );
  }

  if (currentSubSection === 'appearance') {
    return (
      <>
        <Header
          title={t('quote.settings.title')}
          secondaryTitle={t('common.appearance.title')}
          report={false}
        >
          {resetButton(false)}
        </Header>
        <Row>
          <Content
            title={t('common.appearance.font.title')}
            subtitle={t('quote.settings.appearance.font.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.custom')}
              name="quoteFont"
              searchable
              items={googleFonts.map((font: string) => ({ value: font, text: font }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('common.appearance.font.weight.title')}
            subtitle={t('quote.settings.appearance.font.weight.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.weight.title')}
              name="quoteFontWeight"
              items={(
                [
                  ['700', 'bold'],
                  ['100', 'thin'],
                  ['200', 'extra_light'],
                  ['300', 'light'],
                  ['400', 'normal'],
                  ['500', 'medium'],
                  ['600', 'semi_bold'],
                  ['800', 'extra_bold'],
                ] as const
              ).map(([value, key]) => ({
                value,
                text: t(`common.appearance.font.weight.${key}`),
              }))}
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('common.appearance.font.style.title')}
            subtitle={t('quote.settings.appearance.font.style.description')}
          />
          <Action>
            <Dropdown
              label={t('common.appearance.font.style.title')}
              name="quoteFontStyle"
              items={(['normal', 'italic', 'oblique'] as const).map((value) => ({
                value,
                text: t(`common.appearance.font.style.${value}`),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('common.appearance.color.title')}
            subtitle={t('quote.settings.appearance.color.description')}
          />
          <Action>
            <ColourPicker
              name="quoteColor"
              label={t('common.appearance.color.title')}
              defaultValue="#ffffff"
            />
          </Action>
        </Row>
      </>
    );
  }

  return (
    <>
      <Header
        title={t('quote.settings.title')}
        setting="quote"
        element=".quotediv"
        visibilityToggle
      />
      <PreferencesWrapper setting="quote" zoomSetting="zoomQuote" visibilityToggle>
        <Section
          icon={<MdPalette />}
          title={t('common.appearance.title')}
          subtitle={t('quote.settings.appearance.description')}
          onClick={() => onSubSectionChange('appearance', sectionName)}
        >
          {resetButton(true)}
        </Section>
        <Section
          icon={<MdSource />}
          title={t('background.settings.source.title')}
          subtitle={t('quote.settings.source.description')}
          onClick={() => onSubSectionChange('source', sectionName)}
        >
          {sourceDropdown}
        </Section>
        <Row>
          <Content
            title={t('quote.settings.buttons.title')}
            subtitle={t('quote.settings.buttons.description')}
          />
          <Action>
            <Checkbox name="copyButton" text={t('quote.settings.buttons.copy')} />
            <Checkbox name="quoteShareButton" text={t('quote.widget.share')} />
            <Checkbox name="favouriteQuoteEnabled" text={t('quote.settings.buttons.favourite')} />
          </Action>
        </Row>
        <Row>
          <Content
            title={t('quote.settings.frequency.title')}
            subtitle={t('quote.settings.frequency.description')}
          />
          <Action>
            <Dropdown
              name="quoteFrequency"
              label={t('quote.settings.frequency.title')}
              onChange={(value: string) => {
                setRawSetting('quoteStartTime', String(Date.now()));
                if (getRawSetting('quoteFrequency') === 'refresh' && value !== 'refresh') {
                  removeRawSetting('quoteQueue');
                }
                window.dispatchEvent(
                  new CustomEvent('frequencyChanged', { detail: { type: 'quote' } }),
                );
              }}
              items={FREQUENCY_OPTIONS.map((option) => ({
                value: option.value,
                text: t(option.text),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('settings.controls.additional_settings')}
            subtitle={t('quote.settings.description')}
          />
          <Action>
            <Checkbox
              name="authorDetails"
              text={t('quote.settings.author_details')}
              element=".other"
            />
            <Checkbox
              name="authorLink"
              text={t('quote.settings.author_link')}
              element=".other"
              disabled={!authorDetails}
            />
            <Checkbox
              name="authorImg"
              text={t('quote.settings.author_img')}
              element=".other"
              disabled={!authorDetails}
            />
          </Action>
        </Row>
      </PreferencesWrapper>
    </>
  );
}

export default QuoteOptions;

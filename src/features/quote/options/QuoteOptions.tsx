import { useEffect, type ComponentType, type MouseEvent, type ReactNode } from 'react';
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
import { Button as LegacyButton } from 'components/Elements';
import { Checkbox, ColourPicker, Dropdown, Textarea } from 'components/Form/Settings';
import {
  Action,
  Content,
  Header,
  PreferencesWrapper,
  Row,
  Section,
} from 'components/Layout/Settings';
import googleFonts from 'config/googleFonts.json';
import variables from 'config/variables';
import { useT } from 'contexts';
import LegacyItems from 'features/marketplace/components/Items/Items';
import LegacySuggestedPacks from 'features/marketplace/components/SuggestedPacks';
import { setRawSetting, useRawSetting, useSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import { FREQUENCY_OPTIONS } from 'utils/frequencyManager';
import { uninstall } from 'utils/marketplace';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: (event: MouseEvent) => void;
  icon: ReactNode;
  label: string;
}>;

type Pack = { id?: string; name: string; type: string; quotes?: unknown[] };

const Items = LegacyItems as unknown as ComponentType<{
  items: Pack[];
  isAdded: boolean;
  filter: string;
  toggleFunction: (pack: Pack) => void;
  onUninstall: (type: string, name: string) => void;
  onTogglePack: () => void;
  viewType: string;
  showChips: boolean;
}>;

const SuggestedPacks = LegacySuggestedPacks as ComponentType<{ category: string }>;

type CustomQuote = { quote: string; author: string };

const section = 'modals.main.settings.sections.quote';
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
    localStorage.removeItem('quoteQueue');
    localStorage.removeItem('currentQuote');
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
    EventBus.emit('showReminder');
  };

  const resizeQuotes = (quotes: CustomQuote[]) => {
    saveQuotes(quotes);
    localStorage.removeItem('quoteQueue');
    localStorage.removeItem('currentQuote');
  };

  const addQuote = () => resizeQuotes([...customQuotes, { quote: '', author: '' }]);

  const resetAppearance = () => {
    localStorage.removeItem('quoteFont');
    localStorage.removeItem('quoteFontStyle');
    setRawSetting('quoteFontWeight', '700');
    setRawSetting('quoteColor', '#ffffff');
    EventBus.emit('refresh', 'quote');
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
      label={t('modals.main.settings.buttons.reset')}
    />
  );

  const addButton = (
    <Button type="settings" onClick={addQuote} icon={<MdAdd />} label={t(`${section}.add`)} />
  );

  const sourceDropdown = (
    <Dropdown
      name="quoteType"
      label={t('modals.main.settings.sections.background.type.title')}
      category="quote"
      items={[
        ...(quotePacksAvailable
          ? [{ value: 'quote_pack', text: t('modals.main.marketplace.title') }]
          : []),
        { value: 'custom', text: t(`${section}.custom`) },
      ]}
    />
  );

  const removePack = (type: string, name: string) => {
    if (
      quotePacks.length === 1 &&
      (quotePacks[0]?.id === defaultPack || quotePacks[0]?.name === name)
    ) {
      toast(t('toasts.quote_pack_only_one'));
      return;
    }

    uninstall(type, name);
    toast(t('toasts.uninstalled'));
    variables.stats.postEvent('marketplace-item', `${name} uninstalled`);
    variables.stats.postEvent('marketplace', 'Uninstall');
    window.dispatchEvent(new Event('installedAddonsChanged'));
  };

  const count = (amount: number, key: string) =>
    `${amount} ${t(`${key}.${amount === 1 ? 'singular' : 'plural'}`)}`;

  if (currentSubSection === 'source') {
    const totalQuotes = quotePacks.reduce((total, pack) => total + (pack.quotes?.length || 0), 0);

    return (
      <>
        <Header
          title={t(`${section}.title`)}
          secondaryTitle={t('modals.main.settings.sections.background.source.title')}
          report={false}
        />
        <Row final>
          <Content
            title={t('modals.main.settings.sections.background.source.title')}
            subtitle={t(`${section}.source_subtitle`)}
          />
          <Action>{sourceDropdown}</Action>
        </Row>
        {quoteType === 'custom' && (
          <>
            <Row final>
              <Content title={t(`${section}.custom`)} subtitle={t(`${section}.custom_subtitle`)} />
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
                          {t(`${section}.title`)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            resizeQuotes(customQuotes.filter((_, position) => position !== index))
                          }
                          aria-label={t('modals.main.marketplace.product.buttons.remove')}
                          className="flex cursor-pointer items-center justify-center rounded-[8px] border border-solid border-black/10 bg-modal-active p-2 text-[1.2rem] text-glass-foreground opacity-70 transition-all duration-200 group-hover:opacity-100 hover:scale-105 hover:border-[rgb(255_100_100/30%)] hover:bg-[rgb(255_100_100/15%)] hover:text-[rgb(255_100_100/90%)] active:scale-95 dark:border-white/10"
                        >
                          <MdCancel />
                        </button>
                      </div>
                      <div className="flex w-full flex-col gap-2">
                        <Textarea
                          value={quote.quote}
                          placeholder={t(`${section}.title`)}
                          onChange={(event) => editQuote(index, { quote: event.target.value })}
                          minRows={3}
                          className={`${field} min-h-20 resize-y! rounded-[8px]! border-black/10! bg-background! px-3.5! py-3! text-[1rem]! leading-[1.6]! focus:border-[#ff5c25]! dark:border-white/10!`}
                        />
                      </div>
                      <div className="flex w-full flex-col gap-2">
                        <label className="block text-[16px] text-glass-foreground">
                          {t(`${section}.author`)}
                        </label>
                        <input
                          type="text"
                          value={quote.author}
                          placeholder={t(`${section}.author`)}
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
                  {t(`${section}.no_quotes`)}
                </span>
                <span className="mb-2 max-w-[400px] text-[0.95rem] text-glass-muted">
                  {t('modals.main.settings.sections.message.add_some')}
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
                title={t(`${section}.installed_packs_title`)}
                subtitle={`${count(quotePacks.length, 'modals.main.settings.sections.background.source.pack_count')} • ${count(totalQuotes, `${section}.quote_count`)}`}
              />
              <Action>
                <Button
                  type="settings"
                  onClick={() => navigate('/discover/quote_packs')}
                  icon={<MdExplore />}
                  label={t(`${section}.get_more`)}
                />
              </Action>
            </Row>
            <Items
              items={quotePacks}
              isAdded
              filter=""
              toggleFunction={(pack) => {
                navigate(`/discover/item/${pack.id || pack.name}`);
                variables.stats.postEvent('marketplace', 'ItemPage viewed');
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
    const weight = `${section}.appearance.font_weight`;
    const style = `${section}.appearance.font_style`;

    return (
      <>
        <Header
          title={t(`${section}.title`)}
          secondaryTitle={t(`${section}.appearance.title`)}
          report={false}
        >
          {resetButton(false)}
        </Header>
        <Row>
          <Content
            title={t(`${section}.appearance.font.title`)}
            subtitle={t(`${section}.appearance.font.description`)}
          />
          <Action>
            <Dropdown
              label={t(`${section}.appearance.font.custom`)}
              name="quoteFont"
              category="quote"
              searchable
              items={googleFonts.map((font: string) => ({ value: font, text: font }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${weight}.title`)} subtitle={t(`${weight}.description`)} />
          <Action>
            <Dropdown
              label={t(`${weight}.title`)}
              name="quoteFontWeight"
              category="quote"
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
              ).map(([value, key]) => ({ value, text: t(`${weight}.${key}`) }))}
            />
          </Action>
        </Row>
        <Row>
          <Content title={t(`${style}.title`)} subtitle={t(`${style}.description`)} />
          <Action>
            <Dropdown
              label={t(`${style}.title`)}
              name="quoteFontStyle"
              category="quote"
              items={(['normal', 'italic', 'oblique'] as const).map((value) => ({
                value,
                text: t(`${style}.${value}`),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t(`${section}.appearance.color.title`)}
            subtitle={t(`${section}.appearance.color.description`)}
          />
          <Action>
            <ColourPicker
              name="quoteColor"
              label={t(`${section}.appearance.color.title`)}
              category="quote"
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
        title={t(`${section}.title`)}
        setting="quote"
        category="quote"
        element=".quotediv"
        visibilityToggle
      />
      <PreferencesWrapper setting="quote" zoomSetting="zoomQuote" category="quote" visibilityToggle>
        <Section
          icon={<MdPalette />}
          title={t(`${section}.appearance.title`)}
          subtitle={t(`${section}.appearance.description`)}
          onClick={() => onSubSectionChange('appearance', sectionName)}
        >
          {resetButton(true)}
        </Section>
        <Section
          icon={<MdSource />}
          title={t('modals.main.settings.sections.background.source.title')}
          subtitle={t(`${section}.source_subtitle`)}
          onClick={() => onSubSectionChange('source', sectionName)}
        >
          {sourceDropdown}
        </Section>
        <Row>
          <Content
            title={t(`${section}.buttons.title`)}
            subtitle={t(`${section}.buttons.subtitle`)}
          />
          <Action>
            <Checkbox name="copyButton" text={t(`${section}.buttons.copy`)} category="quote" />
            <Checkbox name="quoteShareButton" text={t('widgets.quote.share')} category="quote" />
            <Checkbox
              name="favouriteQuoteEnabled"
              text={t(`${section}.buttons.favourite`)}
              category="quote"
            />
          </Action>
        </Row>
        <Row>
          <Content
            title={t(`${section}.frequency.title`)}
            subtitle={t(`${section}.frequency.subtitle`)}
          />
          <Action>
            <Dropdown
              name="quoteFrequency"
              label={t(`${section}.frequency.title`)}
              onChange={(value: string) => {
                localStorage.setItem('quoteStartTime', String(Date.now()));
                if (localStorage.getItem('quoteFrequency') === 'refresh' && value !== 'refresh') {
                  localStorage.removeItem('quoteQueue');
                }
                window.dispatchEvent(
                  new CustomEvent('frequencyChanged', { detail: { type: 'quote' } }),
                );
              }}
              items={FREQUENCY_OPTIONS.map((option: { value: string; text: string }) => ({
                value: option.value,
                text: t(option.text),
              }))}
            />
          </Action>
        </Row>
        <Row final>
          <Content
            title={t('modals.main.settings.additional_settings')}
            subtitle={t(`${section}.additional`)}
          />
          <Action>
            <Checkbox name="authorDetails" text={t(`${section}.author_details`)} element=".other" />
            <Checkbox
              name="authorLink"
              text={t(`${section}.author_link`)}
              element=".other"
              disabled={!authorDetails}
            />
            <Checkbox
              name="authorImg"
              text={t(`${section}.author_img`)}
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

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n';
import { QuoteResetButton } from '@/features/quote/options/quote-controls';

export function QuoteAppearance() {
  const t = useT();

  return (
    <>
      <Header
        title={t('quote.settings.title')}
        secondaryTitle={t('common.appearance.title')}
        report={false}
      >
        <QuoteResetButton />
      </Header>
      <Row>
        <Content
          title={t('common.appearance.font.title')}
          subtitle={t('quote.settings.appearance.font.description')}
        />
        <Action>
          <Dropdown
            label={t('common.appearance.font.custom')}
            name="quote.font.family"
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
            name="quote.font.weight"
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
            name="quote.font.style"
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
            name="quote.colour"
            label={t('common.appearance.color.title')}
            defaultValue="#ffffff"
          />
        </Action>
      </Row>
    </>
  );
}

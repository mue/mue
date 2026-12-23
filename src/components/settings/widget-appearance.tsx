import { PaletteIcon, RefreshCwIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Button } from '@/components/ui/button';
import googleFonts from '@/config/google-fonts.json';
import { useT } from '@/lib/i18n';
import { useSettingActions } from '@/lib/settings';

type Widget = 'greeting' | 'quote' | 'time';
type Font = `${Widget}.font` | 'app.widgetFont' | 'app.settingsFont';

const fonts = googleFonts.map((font) => ({ value: font, text: font }));
const weights = [
  ['100', 'thin'],
  ['200', 'extra_light'],
  ['300', 'light'],
  ['400', 'normal'],
  ['500', 'medium'],
  ['600', 'semi_bold'],
  ['700', 'bold'],
  ['800', 'extra_bold'],
] as const;

const styles = ['normal', 'italic', 'oblique'] as const;

export function FontFamily({ font }: { font: Font }) {
  const t = useT();

  return (
    <Dropdown
      label={t('common.appearance.font.custom')}
      name={`${font}.family`}
      searchable
      items={fonts}
    />
  );
}

export function FontWeight({ font }: { font: Font }) {
  const t = useT();

  return (
    <Dropdown
      label={t('common.appearance.font.weight.title')}
      name={`${font}.weight`}
      items={weights.map(([value, key]) => ({
        value,
        text: t(`common.appearance.font.weight.${key}`),
      }))}
    />
  );
}

export function FontStyle({ font }: { font: Font }) {
  const t = useT();

  return (
    <Dropdown
      label={t('common.appearance.font.style.title')}
      name={`${font}.style`}
      items={styles.map((value) => ({ value, text: t(`common.appearance.font.style.${value}`) }))}
    />
  );
}

function ResetAppearance({ widget }: { widget: Widget }) {
  const t = useT();
  const { resetSetting } = useSettingActions();

  return (
    <Button
      type="settings"
      onClick={(event) => {
        event.stopPropagation();
        resetSetting(`${widget}.font`);
        resetSetting(`${widget}.colour`);

        if (widget === 'time') {
          resetSetting('time.verticalColours');
        }

        toast(t('toasts.reset'));
      }}
      icon={<RefreshCwIcon />}
      label={t('common.actions.reset')}
    />
  );
}

export function AppearanceSection({ widget, onOpen }: { widget: Widget; onOpen: () => void }) {
  const t = useT();

  return (
    <Section
      icon={<PaletteIcon />}
      title={t('common.appearance.title')}
      subtitle={t(`${widget}.settings.appearance.description`)}
      onClick={onOpen}
    >
      <ResetAppearance widget={widget} />
    </Section>
  );
}

export function WidgetAppearance({ widget }: { widget: Widget }) {
  const t = useT();
  const font = `${widget}.font` as const;

  const row = (title: string, subtitle: string, control: ReactNode, final = false) => {
    return (
      <Row final={final}>
        <Content title={title} subtitle={subtitle} />
        <Action>{control}</Action>
      </Row>
    );
  };

  return (
    <>
      <Header
        title={t(`${widget}.settings.title`)}
        secondaryTitle={t('common.appearance.title')}
        report={false}
      >
        <ResetAppearance widget={widget} />
      </Header>

      {row(
        t('common.appearance.font.title'),
        t(`${widget}.settings.appearance.font.description`),
        <FontFamily font={font} />,
      )}

      {row(
        t('common.appearance.font.weight.title'),
        t(`${widget}.settings.appearance.font.weight.description`),
        <FontWeight font={font} />,
      )}

      {row(
        t('common.appearance.font.style.title'),
        t(`${widget}.settings.appearance.font.style.description`),
        <FontStyle font={font} />,
      )}

      {row(
        t('common.appearance.color.title'),
        t(`${widget}.settings.appearance.color.description`),
        <ColourPicker
          name={`${widget}.colour`}
          label={t('common.appearance.color.title')}
          defaultValue="#ffffff"
        />,
        true,
      )}
    </>
  );
}

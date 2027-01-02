import { cn } from 'cn';
import { BanIcon, ImageIcon, ImageUpIcon } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';

import mue from '@/assets/icon.png';
import { field } from '@/components/classes';
import { Tiles } from '@/components/settings/controls/tiles';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { shrinkIcon } from '@/features/settings/api/tab-icon/shrink-icon';
import {
  cleanIconText,
  isIconImage,
  TAB_ICONS,
  type TabIconStyle,
} from '@/features/settings/api/tab-icon/tab-icon';

const PICTURES = { mue, ...TAB_ICONS };
const STYLES = [...Object.keys(PICTURES), 'none', 'custom'] as TabIconStyle[];

function IconPreview({ style }: { style: TabIconStyle }) {
  const icon = useSetting('app.tabIcon');

  if (style === 'none') {
    return <BanIcon className="text-[24px] text-muted-foreground" />;
  }

  const text = cleanIconText(icon);
  const picture = style === 'custom' ? isIconImage(icon) && icon : PICTURES[style];

  if (picture) {
    return <img src={picture} alt="" className="size-12 object-contain" />;
  }

  return text ? (
    <span className="max-w-full truncate px-2 text-[36px] leading-[1.3]">{text}</span>
  ) : (
    <ImageUpIcon className="text-[24px] text-muted-foreground" />
  );
}

export function TabIconRow() {
  const t = useT();
  const icon = useSetting('app.tabIcon');
  const custom = useSetting('app.tabIconStyle') === 'custom';

  const file = useRef<HTMLInputElement>(null);

  const title = t('settings.advanced.tab_icon.title');

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];

    event.target.value = '';

    if (!chosen) {
      return;
    }

    try {
      setSetting('app.tabIcon', await shrinkIcon(chosen));
    } catch (error) {
      console.error('Could not read the icon:', error);
      toast(t('toasts.images_failed', { names: chosen.name }));
    }
  };

  return (
    <>
      <Row stacked title={title}>
        <Tiles
          name="app.tabIconStyle"
          label={title}
          options={STYLES.map((style) => ({
            value: style,
            label: t(`settings.advanced.tab_icon.options.${style}`),
            preview: <IconPreview style={style} />,
          }))}
        />
      </Row>

      {custom && (
        <Row title={t('settings.advanced.tab_icon.custom')} reset="app.tabIcon">
          <input
            type="text"
            aria-label={t('settings.advanced.tab_icon.emoji')}
            placeholder={t('settings.advanced.tab_icon.emoji')}
            value={isIconImage(icon) ? '' : cleanIconText(icon)}
            onChange={(event) => setSetting('app.tabIcon', cleanIconText(event.target.value))}
            className={cn(field, 'w-[84px]')}
          />

          <input ref={file} type="file" accept="image/*" onChange={upload} hidden />

          <Button
            onClick={() => file.current?.click()}
            icon={<ImageIcon />}
            label={t('quicklinks.widget.choose_image')}
          />
        </Row>
      )}
    </>
  );
}

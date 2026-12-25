import { cn } from 'cn';
import { ImageIcon } from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';
import { toast } from 'sonner';

import { field } from '@/components/classes';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import { shrinkIcon } from '@/features/settings/api/shrink-icon';
import { cleanIconText, isIconImage } from '@/features/settings/api/tab-icon';

export function TabIconRow() {
  const t = useT();
  const icon = useSetting('app.tabIcon');

  const file = useRef<HTMLInputElement>(null);

  const image = isIconImage(icon);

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
    <Row title={t('settings.advanced.tab_icon.title')} reset="app.tabIcon">
      {image && <img src={icon} alt="" className="size-6 self-center object-contain" />}

      <input
        type="text"
        aria-label={t('settings.advanced.tab_icon.emoji')}
        placeholder={t('settings.advanced.tab_icon.emoji')}
        value={image ? '' : cleanIconText(icon)}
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
  );
}

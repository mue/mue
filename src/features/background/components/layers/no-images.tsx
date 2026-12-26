import { ImagePlusIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

export function NoImages() {
  const t = useT();

  return (
    <div className="glass absolute bottom-4 left-4 z-1 flex items-center gap-4 px-4 py-3 page-fade">
      <ImagePlusIcon className="shrink-0 text-[22px]" />

      <div className="flex flex-col gap-0.5">
        <span className="text-[15px] font-medium">{t('background.widget.no_images.title')}</span>

        <span className="text-[13px] text-glass-muted">
          {t('background.widget.no_images.description')}
        </span>
      </div>

      <button
        type="button"
        className="cursor-pointer rounded-[10px] border-0 bg-glass-foreground/8 px-4 py-2 text-[14px] font-medium text-inherit transition-colors duration-150 hover:bg-glass-foreground/16 focus-visible:ring-2 focus-visible:ring-glass-foreground"
        onClick={() => navigate('/settings/background/source')}
      >
        {t('background.widget.no_images.button')}
      </button>
    </div>
  );
}

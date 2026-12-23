import { EyeOffIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { linkStyle, modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { updateSetting } from '@/lib/settings';

import type { Info } from '@/features/background/components/photo-info';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';

type Props = { modalClose: () => void; info: Info };

export function ExcludeModal({ modalClose, info }: Props) {
  const t = useT();

  const title = t('background.widget.exclude.title');
  const category = info.source === 'api:mue' ? info.category : undefined;

  const exclude = () => {
    const key = info.pun ?? info.url;

    if (typeof key === 'string') {
      updateSetting('background.exclude', (excluded) => [...excluded, key].slice(-50));
    }

    modalClose();
  };

  const chooseCategories = () => {
    modalClose();
    navigate('/settings/background/source');
  };

  return (
    <div className={smallModal}>
      <ModalHeader title={title} onClose={modalClose} />

      <img
        src={getProxiedImageUrl(info.url)}
        alt=""
        className="h-[180px] w-full rounded-[12px] bg-muted object-cover"
      />

      <div className={`${subtitleStyle} flex flex-col items-start gap-2 leading-normal`}>
        <span className="text-foreground">{t('background.widget.exclude.description')}</span>

        {category && (
          <>
            <span>{t('background.widget.exclude.category', { category })}</span>

            <button
              type="button"
              className={`${linkStyle} rounded-[4px] border-0 bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-ring`}
              onClick={chooseCategories}
            >
              {t('background.widget.exclude.choose_categories')}
            </button>
          </>
        )}
      </div>

      <div className={modalFooter}>
        <Button label={t('common.actions.cancel')} onClick={modalClose} />
        <Button type="primary" icon={<EyeOffIcon />} label={title} onClick={exclude} />
      </div>
    </div>
  );
}

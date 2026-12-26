import type { ReactNode } from 'react';

import { useT } from '@/lib/i18n';

import { addUTMParams, getAttributionConfig } from '@/features/background/api/credit/attribution';
import type { Info } from '@/features/background/components/photo-info/photo-info';

const linkClass =
  'text-inherit underline decoration-current/35 underline-offset-3 hover:decoration-current';

export function Credit({ info }: { info: Info }) {
  const t = useT();

  const config = getAttributionConfig(info);
  const external = { target: '_blank', rel: 'noopener noreferrer', className: linkClass };

  let credit: ReactNode = info.credit;
  const photographer =
    info.photographerURL ||
    (info.source === 'mue' && info.credit
      ? `https://mue.photos/@${info.credit.toLowerCase().replace(/\s+/g, '-')}`
      : null);

  if (config.photographer_link && photographer) {
    credit = (
      <a href={addUTMParams(photographer, config)} {...external}>
        {info.credit}
      </a>
    );
  }

  if (config.source_link && config.source_name) {
    credit = (
      <>
        {credit}
        {' on '}

        {config.source_url ? (
          <a href={addUTMParams(config.source_url, config)} {...external}>
            {config.source_name}
          </a>
        ) : (
          config.source_name
        )}
      </>
    );
  }

  if (config.format === 'custom' && config.custom_text) {
    return info.photoURL ? (
      <a href={addUTMParams(info.photoURL, config)} {...external}>
        {config.custom_text}
      </a>
    ) : (
      config.custom_text
    );
  }

  const label = t('background.widget.credit');
  const photo =
    config.photo_page_link && info.photoURL ? (
      <a href={addUTMParams(info.photoURL, config)} {...external}>
        {label}
      </a>
    ) : (
      label
    );

  return (
    <>
      {photo} {credit}
    </>
  );
}

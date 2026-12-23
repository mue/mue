import {
  ArrowUpRightIcon,
  FolderOpenIcon,
  ShapesIcon,
  TriangleAlertIcon,
  UserIcon,
  XIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import type { QuoteData } from '@/features/quote/api/quote-loader';

const link =
  'inline-flex cursor-pointer items-center gap-1 text-[#ff5c25] no-underline transition-opacity duration-200 hover:underline hover:opacity-80 [&_svg]:text-[0.9rem] [&_svg]:transition-transform [&_svg]:duration-200 hover:[&_svg]:translate-x-0.5';

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 rounded-[8px] p-3 transition-[background] duration-200 hover:bg-modal-active">
      <div className="flex items-center justify-center rounded-full bg-modal p-2 text-[1.2rem] text-glass-foreground">
        {icon}
      </div>

      <div className="flex flex-1 flex-col gap-1">
        <span className="text-[0.75rem] font-semibold tracking-[0.5px] text-glass-muted uppercase">
          {label}
        </span>

        <span className="text-[0.95rem] text-glass-foreground capitalize">{children}</span>
      </div>
    </div>
  );
}

type Props = { modalClose: () => void; quoteData: QuoteData };

export default function QuoteInfoModal({ modalClose, quoteData }: Props) {
  const t = useT();
  const quoteType = useSetting('quote.type');
  const offline = useSetting('app.offlineMode');

  const kind = offline
    ? 'offline'
    : quoteType === 'custom'
      ? 'custom'
      : quoteType === 'quote_pack'
        ? 'pack'
        : 'unknown';

  const source =
    kind === 'pack' && quoteData.packName
      ? quoteData.packName
      : t(`quote.widget.info.source.options.${kind}`);

  const openPack = (packId: string) => {
    modalClose();
    setTimeout(() => navigate(`/discover/item/${packId}`), 300);
  };

  return (
    <div className="box-border flex w-[550px] max-w-[90vw] flex-col gap-[15px] bg-modal-secondary p-[15px]">
      <div className="flex items-center justify-between">
        <h4 className="m-0 cursor-pointer text-[1.25rem]">{t('quote.widget.info.title')}</h4>

        <Hint label={t('welcome.buttons.close')}>
          <div className="relative grid">
            <button
              type="button"
              onClick={modalClose}
              aria-label={t('welcome.buttons.close')}
              className="grid cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent p-2 text-inherit transition-[background] duration-200 hover:bg-modal-active [&_svg]:text-[1.5rem]"
            >
              <XIcon />
            </button>
          </div>
        </Hint>
      </div>

      <div className="grid grid-cols-1 gap-6 py-4">
        {(quoteData.authorimg || quoteData.authorOccupation) && (
          <div className="flex items-start gap-4 rounded-[8px] border border-solid border-[rgb(255_152_0/30%)] bg-[rgb(255_152_0/10%)] p-4">
            <div className="shrink-0 text-[1.5rem] text-[#ff9800]">
              <TriangleAlertIcon />
            </div>

            <div className="flex-1 wrap-break-word">
              <p className="m-0 text-[0.9rem] leading-[1.5] text-glass-foreground">
                {t('quote.widget.info.warning')}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <InfoRow icon={<ShapesIcon />} label={t('quote.widget.info.type.title')}>
            {t(`quote.widget.info.type.options.${kind}`)}
          </InfoRow>

          {quoteData.realAuthor && quoteData.realAuthor !== quoteData.author && (
            <InfoRow icon={<UserIcon />} label={t('quote.widget.info.original_author')}>
              {quoteData.realAuthor}
            </InfoRow>
          )}

          <InfoRow icon={<FolderOpenIcon />} label={t('quote.widget.info.source.title')}>
            {quoteData.packId ? (
              <button
                type="button"
                onClick={() => openPack(quoteData.packId as string)}
                className={`${link} border-0 bg-transparent p-0 font-[inherit] text-[length:inherit] capitalize`}
              >
                {source}
                <ArrowUpRightIcon />
              </button>
            ) : (
              source
            )}
          </InfoRow>

          {quoteData.authorOccupation && quoteData.authorOccupation !== 'Unknown' && (
            <InfoRow icon={<UserIcon />} label={t('quote.widget.info.occupation')}>
              {quoteData.authorOccupation}
            </InfoRow>
          )}

          {quoteData.authorlink && (
            <InfoRow icon={<FolderOpenIcon />} label={t('quote.widget.info.wikipedia')}>
              <a
                href={quoteData.authorlink}
                target="_blank"
                rel="noopener noreferrer"
                className={link}
              >
                {t('quote.widget.info.view_article')}
                <ArrowUpRightIcon />
              </a>
            </InfoRow>
          )}
        </div>

        <div className="flex justify-end border-0 border-t border-solid border-modal-active pt-4">
          <Button type="settings" onClick={modalClose} label={t('welcome.buttons.close')} />
        </div>
      </div>
    </div>
  );
}

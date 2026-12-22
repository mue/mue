import type { ComponentType, ReactNode } from 'react';
import { HiMiniArrowUpRight } from 'react-icons/hi2';
import { MdCategory, MdClose, MdPerson, MdSource, MdWarning } from 'react-icons/md';
import { useNavigate } from 'react-router';
import { Button as LegacyButton, Tooltip as LegacyTooltip } from 'components/Elements';
import { useT } from 'contexts';
import { useSetting } from 'lib/settings';
import type { QuoteData } from '../api/quoteLoader';

const Button = LegacyButton as ComponentType<{ type: string; onClick: () => void; label: string }>;
const Tooltip = LegacyTooltip as unknown as ComponentType<{ title: string; children: ReactNode }>;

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
  const navigate = useNavigate();
  const quoteType = useSetting('quoteType');
  const offline = useSetting('offlineMode');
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
      : t(`widgets.quote.info.source_${kind}`);

  const openPack = (packId: string) => {
    modalClose();
    setTimeout(() => navigate(`/discover/item/${packId}`), 300);
  };

  return (
    <div className="flex w-[550px] flex-col gap-[15px] bg-modal-secondary p-[15px]">
      <div className="flex items-center justify-between">
        <h4 className="m-0 text-[1.25rem]">{t('widgets.quote.info.title')}</h4>
        <Tooltip title={t('modals.welcome.buttons.close')}>
          <button
            type="button"
            onClick={modalClose}
            aria-label={t('modals.welcome.buttons.close')}
            className="grid cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent p-2 text-inherit transition-[background] duration-200 hover:bg-modal-active [&_svg]:text-[1.5rem]"
          >
            <MdClose />
          </button>
        </Tooltip>
      </div>
      <div className="grid grid-cols-1 gap-6 py-4">
        {(quoteData.authorimg || quoteData.authorOccupation) && (
          <div className="flex items-start gap-4 rounded-[8px] border border-solid border-[rgb(255_152_0/30%)] bg-[rgb(255_152_0/10%)] p-4">
            <div className="shrink-0 text-[1.5rem] text-[#ff9800]">
              <MdWarning />
            </div>
            <div className="flex-1 wrap-break-word">
              <p className="m-0 text-[0.9rem] leading-[1.5] text-glass-foreground">
                {t('widgets.quote.info.warning')}
              </p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <InfoRow icon={<MdCategory />} label={t('widgets.quote.info.type')}>
            {t(`widgets.quote.info.type_${kind}`)}
          </InfoRow>
          {quoteData.realAuthor && quoteData.realAuthor !== quoteData.author && (
            <InfoRow icon={<MdPerson />} label={t('widgets.quote.info.original_author')}>
              {quoteData.realAuthor}
            </InfoRow>
          )}
          <InfoRow icon={<MdSource />} label={t('widgets.quote.info.source')}>
            {quoteData.packId ? (
              <button
                type="button"
                onClick={() => openPack(quoteData.packId as string)}
                className={`${link} border-0 bg-transparent p-0 font-[inherit] text-[length:inherit] capitalize`}
              >
                {source}
                <HiMiniArrowUpRight />
              </button>
            ) : (
              source
            )}
          </InfoRow>
          {quoteData.authorOccupation && quoteData.authorOccupation !== 'Unknown' && (
            <InfoRow icon={<MdPerson />} label={t('widgets.quote.info.occupation')}>
              {quoteData.authorOccupation}
            </InfoRow>
          )}
          {quoteData.authorlink && (
            <InfoRow icon={<MdSource />} label={t('widgets.quote.info.wikipedia')}>
              <a
                href={quoteData.authorlink}
                target="_blank"
                rel="noopener noreferrer"
                className={link}
              >
                {t('widgets.quote.info.view_article')}
                <HiMiniArrowUpRight />
              </a>
            </InfoRow>
          )}
        </div>
        <div className="flex justify-end border-0 border-t border-solid border-modal-active pt-4">
          <Button type="settings" onClick={modalClose} label={t('modals.welcome.buttons.close')} />
        </div>
      </div>
    </div>
  );
}

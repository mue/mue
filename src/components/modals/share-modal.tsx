import type { ReactNode } from 'react';
import { AiFillWechat } from 'react-icons/ai';
import { FaFacebookF } from 'react-icons/fa';
import { MdClose, MdContentCopy, MdEmail } from 'react-icons/md';
import { SiTencentqq, SiX } from 'react-icons/si';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { cn } from 'cn';
import { closeButton, modalHeader, modalInput, smallModal, titleStyle } from '@/components/classes';

type Props = { data: string; modalClose: () => void };

const kind = (data: string) => {
  if (data.startsWith('https://cdn.')) return 'image';
  if (data.startsWith('"')) return 'quote';
  return 'marketplace_item';
};

export function ShareModal({ data, modalClose }: Props) {
  const t = useT();
  const name = t(`modals.share.item_type.${kind(data)}`);
  const close = t('modals.welcome.buttons.close');

  const open = (url: string) => window.open(url, '_blank')?.focus();

  const targets: [ReactNode, 'twitter' | 'facebook' | 'email' | 'wechat' | 'qq', string][] = [
    [
      <SiX key="x" />,
      'twitter',
      `https://x.com/intent/tweet?text=${t('modals.share.twitter_message', { name })}: ${data}`,
    ],
    [<FaFacebookF key="f" />, 'facebook', `https://www.facebook.com/sharer/sharer.php?u=${data}`],
    [
      <MdEmail key="e" />,
      'email',
      `mailto:email@example.com?subject=${encodeURIComponent(t('modals.share.email_subject'))}&body=${encodeURIComponent(t('modals.share.email_body', { name, url: data }))}`,
    ],
    [
      <AiFillWechat key="w" />,
      'wechat',
      `https://api.qrserver.com/v1/create-qr-code/?size=154x154&data=${data}`,
    ],
    [<SiTencentqq key="q" />, 'qq', `https://connect.qq.com/widget/shareqq/index.html?url=${data}`],
  ];

  const copy = () => {
    navigator.clipboard.writeText(data);
    toast(kind(data) === 'quote' ? t('toasts.quote') : t('toasts.link_copied'));
  };

  return (
    <div className={smallModal}>
      <div className={modalHeader}>
        <span className={titleStyle}>{t('widgets.quote.share')}</span>
        <Hint label={close}>
          <button
            type="button"
            className={cn(closeButton, 'border-0 bg-transparent text-inherit [font:inherit]')}
            onClick={modalClose}
            aria-label={close}
          >
            <MdClose />
          </button>
        </Hint>
      </div>
      <div className="flex justify-between gap-[15px] [&_button]:w-10">
        {targets.map(([icon, social, url]) => (
          <Button
            key={social}
            type="icon"
            icon={icon}
            onClick={() => open(url)}
            tooltipTitle={t(`modals.share.social.${social}`)}
          />
        ))}
      </div>
      <div className="flex flex-row gap-[15px] [&_button]:w-10">
        <input type="text" value={data} className={modalInput} readOnly />
        <Button
          type="icon"
          icon={<MdContentCopy />}
          onClick={copy}
          tooltipTitle={t('modals.share.copy_link')}
        />
      </div>
    </div>
  );
}

export default ShareModal;

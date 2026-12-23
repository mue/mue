import { CopyIcon, MailIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { siFacebook, siQq, siWechat, siX } from 'simple-icons';
import { toast } from 'sonner';

import { modalInput, smallModal } from '@/components/classes';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

type Props = { data: string; modalClose: () => void };

const kind = (data: string) => {
  if (data.startsWith('https://cdn.')) {
    return 'image';
  }

  if (data.startsWith('"')) {
    return 'quote';
  }

  return 'marketplace_item';
};

export function ShareModal({ data, modalClose }: Props) {
  const t = useT();
  const name = t(`share.item_type.options.${kind(data)}`);

  const open = (url: string) => window.open(url, '_blank')?.focus();

  const targets: [ReactNode, 'twitter' | 'facebook' | 'email' | 'wechat' | 'qq', string][] = [
    [
      <BrandIcon icon={siX} key="x" />,
      'twitter',
      `https://x.com/intent/tweet?text=${t('share.twitter_message', { name })}: ${data}`,
    ],
    [
      <BrandIcon icon={siFacebook} key="f" />,
      'facebook',
      `https://www.facebook.com/sharer/sharer.php?u=${data}`,
    ],
    [
      <MailIcon key="e" />,
      'email',
      `mailto:email@example.com?subject=${encodeURIComponent(t('share.email_subject'))}&body=${encodeURIComponent(t('share.email_body', { name, url: data }))}`,
    ],
    [
      <BrandIcon icon={siWechat} key="w" />,
      'wechat',
      `https://api.qrserver.com/v1/create-qr-code/?size=154x154&data=${data}`,
    ],
    [
      <BrandIcon icon={siQq} key="q" />,
      'qq',
      `https://connect.qq.com/widget/shareqq/index.html?url=${data}`,
    ],
  ];

  const copy = () => {
    navigator.clipboard.writeText(data);
    toast(kind(data) === 'quote' ? t('toasts.quote_copied') : t('toasts.link_copied'));
  };

  return (
    <div className={smallModal}>
      <ModalHeader title={t('quote.widget.share')} onClose={modalClose} />

      <div className="flex justify-between gap-[15px] [&_button]:w-10">
        {targets.map(([icon, social, url]) => (
          <Button
            key={social}
            type="icon"
            icon={icon}
            onClick={() => open(url)}
            tooltipTitle={t(`share.social.${social}`)}
          />
        ))}
      </div>

      <div className="flex flex-row gap-[15px] [&_button]:w-10">
        <input type="text" value={data} className={modalInput} readOnly />

        <Button
          type="icon"
          icon={<CopyIcon />}
          onClick={copy}
          tooltipTitle={t('share.copy_link')}
        />
      </div>
    </div>
  );
}

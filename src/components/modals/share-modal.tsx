import { CopyIcon, MailIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { siFacebook, siQq, siWechat, siX } from 'simple-icons';

import { smallModal } from '@/components/classes';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';

type Social = 'twitter' | 'facebook' | 'email' | 'wechat' | 'qq';
type Target = { social: Social; icon: ReactNode; url: string };
type Props = { data: string; image?: string; modalClose: () => void };

export function ShareModal({ data, image, modalClose }: Props) {
  const t = useT();

  const name = t(`share.item_type.options.${image ? 'image' : 'quote'}`);
  const encoded = encodeURIComponent(data);
  const tweet = encodeURIComponent(`${t('share.twitter_message', { name })}: ${data}`);
  const subject = encodeURIComponent(t('share.email_subject'));
  const body = encodeURIComponent(t('share.email_body', { name, url: data }));

  const targets: Target[] = [
    {
      social: 'twitter',
      icon: <BrandIcon icon={siX} />,
      url: `https://x.com/intent/tweet?text=${tweet}`,
    },
    {
      social: 'facebook',
      icon: <BrandIcon icon={siFacebook} />,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    },
    {
      social: 'email',
      icon: <MailIcon />,
      url: `mailto:?subject=${subject}&body=${body}`,
    },
    {
      social: 'wechat',
      icon: <BrandIcon icon={siWechat} />,
      url: `https://api.qrserver.com/v1/create-qr-code/?size=154x154&data=${encoded}`,
    },
    {
      social: 'qq',
      icon: <BrandIcon icon={siQq} />,
      url: `https://connect.qq.com/widget/shareqq/index.html?url=${encoded}`,
    },
  ];

  const copy = () => {
    navigator.clipboard.writeText(data);
    toast(image ? t('toasts.link_copied') : t('toasts.quote_copied'));
  };

  return (
    <div className={smallModal}>
      <ModalHeader title={t('quote.widget.share')} onClose={modalClose} />

      {image ? (
        <img src={image} alt="" className="h-[180px] w-full rounded-[12px] bg-muted object-cover" />
      ) : (
        <p className="m-0 line-clamp-6 rounded-[12px] bg-muted p-4 text-[15px] leading-normal text-foreground select-text">
          {data}
        </p>
      )}

      <div className="grid grid-cols-5 gap-1">
        {targets.map(({ social, icon, url }) => (
          <a
            key={social}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="group/target flex flex-col items-center gap-1.5 rounded-[10px] py-1 text-center text-[11px] text-muted-foreground no-underline hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="grid size-11 place-items-center rounded-full bg-secondary text-[18px] text-foreground transition-colors duration-150 group-hover/target:bg-foreground group-hover/target:text-background">
              {icon}
            </span>

            {t(`share.social.${social}`)}
          </a>
        ))}
      </div>

      <Button
        type="primary"
        icon={<CopyIcon />}
        label={image ? t('share.copy_link') : t('quote.widget.copy')}
        onClick={copy}
      />
    </div>
  );
}

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { useState } from 'react';

import { BrandIcon } from '@/components/ui/brand-icon';
import { SmoothImage } from '@/components/ui/smooth-image';

import { originOf } from '@/features/quicklinks/api/icons/find-icon';
import { googleAppIcon } from '@/features/quicklinks/api/icons/google-apps';
import { forgetIcon, iconQuery } from '@/features/quicklinks/api/icons/icon-query';
import { chosenIcon, letterAvatar } from '@/features/quicklinks/api/icons/link-icon';
import { readableOn } from '@/features/settings/api/theme/contrast';

type IconItem = {
  name: string;
  url?: string;
  icon?: string;
  iconType?: unknown;
  iconData?: unknown;
};

type Props = { item: IconItem; size?: number; className?: string };
type PictureProps = { url: string; name: string; size: number; className?: string };

const base = 'inline-flex shrink-0 items-center justify-center select-none';

function Letter({ name, size, className }: Omit<PictureProps, 'url'>) {
  const avatar = letterAvatar(name);

  return (
    <div
      aria-hidden
      className={cn(base, 'flex rounded-full leading-none font-semibold uppercase', className)}
      style={{
        width: size,
        height: size,
        backgroundColor: avatar.backgroundColor,
        color: readableOn(avatar.backgroundColor),
        fontSize: size * 0.5,
      }}
    >
      {avatar.letter}
    </div>
  );
}

function Picture({ url, name, size, className, onFail }: PictureProps & { onFail?: () => void }) {
  const [failed, setFailed] = useState<string | null>(null);

  if (failed === url) {
    return <Letter name={name} size={size} className={className} />;
  }

  return (
    <SmoothImage
      key={url}
      src={url}
      alt=""
      className={cn(base, className)}
      style={{ width: size, height: size, objectFit: 'contain' }}
      referrerPolicy="no-referrer"
      onError={() => {
        setFailed(url);
        onFail?.();
      }}
      draggable={false}
      loading="lazy"
    />
  );
}

function FoundIcon({ url, name, size, className }: PictureProps) {
  const client = useQueryClient();
  const { data, isPending } = useQuery(iconQuery(url));

  if (isPending && originOf(url)) {
    return <div className={cn(base, className)} style={{ width: size, height: size }} />;
  }

  if (!data) {
    return <Letter name={name} size={size} className={className} />;
  }

  const findAgain = () => {
    if (navigator.onLine) {
      forgetIcon(url);
      void client.invalidateQueries({ queryKey: iconQuery(url).queryKey });
    }
  };

  return <Picture url={data} name={name} size={size} className={className} onFail={findAgain} />;
}

export function SmartIcon({ item, size = 32, className }: Props) {
  if (item.iconType === 'emoji' && item.icon) {
    return (
      <div aria-hidden className={cn(base, 'leading-none', className)} style={{ fontSize: size }}>
        {item.icon}
      </div>
    );
  }

  if (item.iconType === 'letter') {
    return <Letter name={item.name} size={size} className={className} />;
  }

  const chosen = chosenIcon(item);

  if (chosen) {
    return <Picture url={chosen} name={item.name} size={size} className={className} />;
  }

  const app = googleAppIcon(item.url ?? '');

  if (app) {
    return (
      <BrandIcon
        icon={app}
        width={size}
        height={size}
        className={cn(base, className)}
        style={{ color: `#${app.hex}` }}
      />
    );
  }

  return <FoundIcon url={item.url ?? ''} name={item.name} size={size} className={className} />;
}

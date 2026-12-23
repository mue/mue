import { useState } from 'react';
import { cn } from 'cn';
import { IconService } from '@/features/quicklinks/api/icon-service';

export type IconItem = {
  name: string;
  url?: string;
  icon?: string;
  iconType?: unknown;
  iconData?: unknown;
};

type Props = { item: IconItem; size?: number; fallbackChain?: string[]; className?: string };

const base = 'inline-flex shrink-0 items-center justify-center select-none';

export function SmartIcon({ item, size = 32, fallbackChain, className }: Props) {
  const identity = `${item.url}|${item.icon}|${item.iconType}|${String(item.iconData ?? '')}`;
  const [failed, setFailed] = useState({ identity, count: 0 });
  const index = failed.identity === identity ? failed.count : 0;

  if (item.iconType === 'emoji' && item.icon) {
    return (
      <div className={cn(base, 'leading-none', className)} style={{ fontSize: size }}>
        {item.icon}
      </div>
    );
  }

  const found = IconService.getIconUrl(item, fallbackChain);
  const urls = found === null ? [] : Array.isArray(found) ? found : [found];
  const url = item.iconType === 'letter' ? undefined : urls[index];

  if (!url) {
    const avatar = IconService.generateLetterAvatar(item.name);
    return (
      <div
        className={cn(
          base,
          'flex rounded-full leading-none font-semibold text-white uppercase',
          className,
        )}
        style={{
          width: size,
          height: size,
          backgroundColor: avatar.backgroundColor,
          fontSize: size * 0.5,
        }}
      >
        {avatar.letter}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={item.name}
      className={cn(base, className)}
      style={{ width: size, height: size }}
      onError={() => setFailed({ identity, count: index + 1 })}
      draggable={false}
      loading="lazy"
    />
  );
}

export default SmartIcon;

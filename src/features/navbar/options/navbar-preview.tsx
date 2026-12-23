import { cn } from 'cn';
import { SettingsIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useSetting } from '@/lib/settings';

import { PhotoStage } from '@/features/background/components/photo-stage';
import { useNavbarButton } from '@/features/navbar/components/navbar-button';

export function NavbarPreview({ icons }: { icons: ReactNode[] }) {
  const hover = useSetting('navbar.hover');
  const button = useNavbarButton();

  return (
    <PhotoStage className="group grid h-[160px] place-items-center">
      <div
        aria-hidden
        className={cn(
          'relative flex gap-2 transition-opacity duration-200',
          hover && 'opacity-30 group-hover:opacity-100',
        )}
      >
        {[...icons, <SettingsIcon key="settings" />].map((icon, index) => (
          <span
            key={index}
            className={cn(button.className, 'pointer-events-none')}
            style={button.style}
          >
            {icon}
          </span>
        ))}
      </div>
    </PhotoStage>
  );
}

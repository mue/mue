import { LayoutGridIcon, PlusIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { SmartIcon } from '@/components/ui/smart-icon';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { NavbarPopup, popupEmpty } from '@/features/navbar/components/navbar-popup';

export function Apps() {
  const t = useT();
  const apps = useSetting('navbar.apps.links');

  return (
    <NavbarPopup name="apps" icon={LayoutGridIcon} label={t('navbar.widget.apps.title')}>
      {apps.length > 0 ? (
        <div className="grid max-h-[65vh] grid-cols-4 gap-1 overflow-y-auto px-2 pt-1 pb-2">
          {apps.map((app) => (
            <Hint key={app.key} label={app.name}>
              <a
                href={app.url}
                className="flex min-w-0 flex-col items-center gap-2 rounded-(--radius-control) px-1 py-2.5 text-glass-foreground no-underline transition-colors duration-150 hover:bg-glass-foreground/10 focus-visible:ring-2 focus-visible:ring-glass-foreground focus-visible:ring-inset [&_img]:rounded-[8px]"
              >
                <SmartIcon item={app} size={32} />
                <span className="w-full truncate text-center text-[12px]">{app.name}</span>
              </a>
            </Hint>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center pb-6">
          <p className={popupEmpty}>{t('navbar.widget.apps.empty')}</p>

          <Button
            onClick={() => navigate('/settings/widgets/navbar')}
            icon={<PlusIcon />}
            label={t('quicklinks.settings.add_link')}
          />
        </div>
      )}
    </NavbarPopup>
  );
}

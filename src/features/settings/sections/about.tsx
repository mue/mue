import { useQuery } from '@tanstack/react-query';
import { ContactIcon, HandHeartIcon, HistoryIcon, MailIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { siDiscord, siX } from 'simple-icons';

import logo from '@/assets/icons/mue_about.png';
import { subtitleStyle } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import {
  DISCORD_SERVER,
  EMAIL,
  GITHUB_URL,
  ORG_NAME,
  PRIVACY_URL,
  REPO_NAME,
  TWITTER_HANDLE,
  VERSION,
} from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { isNewerVersion } from '@/utils/is-newer-version';

import type { SectionProps } from '@/features/settings/settings';

const repo = `${ORG_NAME}/${REPO_NAME}`;
const year = new Date().getFullYear();

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="text-brand-ink no-underline hover:underline"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export function About({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const offline = useOffline();
  const { data: latest, isError } = useQuery({
    queryKey: ['latest-release'],
    queryFn: async ({ signal }) => {
      const url = `${GITHUB_URL}/repos/${repo}/releases/latest`;
      const release = await fetchJSON<{ tag_name: string }>(url, { signal });

      return release.tag_name;
    },
    enabled: !offline,
    staleTime: 60 * 60 * 1000,
  });

  const updateStatus = () => {
    if (offline) {
      return t('settings.about.version.offline_mode');
    }

    if (latest) {
      return isNewerVersion(latest, VERSION)
        ? `${t('settings.about.version.update_available')}: ${latest}`
        : t('settings.about.version.no_update');
    }

    return isError
      ? t('settings.about.version.error.title')
      : t('settings.about.version.checking_update');
  };

  return (
    <div className="m-auto flex flex-col items-center gap-10 py-10 text-center">
      <Header title={t('settings.about.title')} />

      <img draggable={false} className="size-20" src={logo} alt={t('common.alt_text.logo')} />

      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-[28px] leading-[1.2] font-bold tracking-[-0.03em] text-foreground">
          {t('app.name')} {VERSION}
        </h2>

        <span className={subtitleStyle}>{updateStatus()}</span>
      </div>

      <Button
        onClick={() => onSubSectionChange('changelog', sectionName)}
        icon={<HistoryIcon />}
        label={t('settings.changelog.title')}
      />

      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="linkButton"
          href={`https://github.com/sponsors/${ORG_NAME}`}
          icon={<HandHeartIcon />}
          label={t('settings.about.support.donate')}
        />

        <Button
          type="linkIconButton"
          href="https://muetab.com/contact"
          icon={<ContactIcon />}
          tooltipTitle={t('settings.about.contact.title')}
        />

        <Button
          type="linkIconButton"
          href={`mailto:${EMAIL}`}
          icon={<MailIcon />}
          tooltipTitle={t('settings.about.social.email')}
        />

        <Button
          type="linkIconButton"
          href={`https://x.com/${TWITTER_HANDLE}`}
          icon={<BrandIcon icon={siX} />}
          tooltipTitle={t('settings.about.social.twitter')}
        />

        <Button
          type="linkIconButton"
          href={`https://discord.gg/${DISCORD_SERVER}`}
          icon={<BrandIcon icon={siDiscord} />}
          tooltipTitle={t('settings.about.social.discord')}
        />
      </div>

      <div className="flex flex-col gap-2.5 text-[13px] text-muted-foreground">
        <span>
          {t('settings.about.copyright', { startYear: 2018, currentYear: year })}{' '}
          <Link href={`https://github.com/${repo}/graphs/contributors`}>{t('app.author')}</Link>
        </span>

        <span>{t('settings.about.license')}</span>

        <span>
          {t('settings.about.resources_used.bg_images')}:{' '}
          <Link href="https://www.pexels.com">Pexels</Link>,{' '}
          <Link href="https://unsplash.com">Unsplash</Link>
        </span>

        <Link href={PRIVACY_URL}>{t('welcome.privacy.policy_link')}</Link>
      </div>
    </div>
  );
}

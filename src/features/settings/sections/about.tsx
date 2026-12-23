import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ContactIcon, HandHeartIcon, MailIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { siDiscord, siX } from 'simple-icons';

import logo from '@/assets/icons/mue_about.png';
import { linkStyle, panel, subtitleStyle } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import {
  API_URL,
  DISCORD_SERVER,
  EMAIL,
  GITHUB_URL,
  ORG_NAME,
  PRIVACY_URL,
  REPO_NAME,
  SPONSORS_URL,
  TWITTER_HANDLE,
  VERSION,
} from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';
import { isNewerVersion } from '@/utils/is-newer-version';

import others from '@/features/settings/other-contributors.json';

const repo = `${ORG_NAME}/${REPO_NAME}`;
const year = new Date().getFullYear();

type Person = { login: string; avatar: string };
type Credits = {
  contributors: Person[];
  sponsors: Person[] | null;
  photographers: { name: string; count: number }[];
  curators: string[];
};

const empty: Credits = { contributors: [], sponsors: [], photographers: [], curators: [] };

async function fetchCredits(signal: AbortSignal) {
  const get = <T,>(url: string) => fetchJSON<T>(url, { signal });

  const [release, contributors, sponsors, photographers, curators] = await Promise.all([
    get<{ tag_name: string }>(`${GITHUB_URL}/repos/${repo}/releases/latest`),
    get<{ login: string; id: number }[]>(`${GITHUB_URL}/repos/${repo}/contributors`),
    get<{ sponsors: { handle: string; avatar: string }[] }>(`${SPONSORS_URL}/list`),
    get<Credits['photographers']>(`${API_URL}/images/photographers`),
    get<{ data: string[] }>(`${API_URL}/marketplace/curators`),
  ]);

  const credits: Credits = {
    contributors: [
      ...contributors
        .filter(({ login }) => !login.includes('bot'))
        .map(({ login, id }) => ({
          login,
          avatar: `https://avatars.githubusercontent.com/u/${id}?s=128`,
        })),
      ...others.map(({ login, avatar_url }) => ({ login, avatar: `${avatar_url}&s=128` })),
    ],
    sponsors: sponsors.sponsors.length
      ? sponsors.sponsors.map(({ handle, avatar }) => ({
          login: handle,
          avatar: `${avatar.split('?')[0]}?s=128`,
        }))
      : null,
    photographers,
    curators: curators.data,
  };

  return { latest: release.tag_name, credits };
}

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={linkStyle} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Avatars({ people }: { people: Person[] }) {
  return people.map(({ login, avatar }) => (
    <Hint label={login} key={login}>
      <a href={`https://github.com/${login}`} target="_blank" rel="noopener noreferrer">
        <img
          draggable={false}
          src={avatar}
          alt={login}
          loading="lazy"
          className="block size-11 rounded-[10px] bg-muted"
        />
      </a>
    </Hint>
  ));
}

export function About() {
  const t = useT();
  const offline = useOffline();
  const { data, isError } = useQuery({
    queryKey: ['about'],
    queryFn: ({ signal }) => fetchCredits(signal),
    enabled: !offline,
    staleTime: 60 * 60 * 1000,
  });

  const credits = data?.credits ?? empty;

  const offlineText = t('marketplace.offline.description');
  const { update, loading } = offline
    ? { update: offlineText, loading: offlineText }
    : isError
      ? {
          update: t('settings.about.version.error.title'),
          loading: t('settings.about.version.error.description'),
        }
      : data
        ? {
            update: isNewerVersion(data.latest, VERSION)
              ? `${t('settings.about.version.update_available')}: ${data.latest}`
              : t('settings.about.version.no_update'),
            loading: null,
          }
        : { update: t('settings.about.version.checking_update'), loading: t('app.loading') };

  return (
    <>
      <div className={cn(panel, 'flex flex-wrap items-center gap-5 p-5')}>
        <img
          draggable={false}
          className="size-16 shrink-0"
          src={logo}
          alt={t('common.alt_text.logo')}
        />

        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
          <h1 className="m-0 text-[24px] leading-[1.2] font-bold tracking-[-0.03em] text-foreground">
            {t('app.name')} {VERSION}
          </h1>

          <span className={subtitleStyle}>{update}</span>

          <span className={cn(subtitleStyle, 'mt-1.5 text-[13px]')}>
            {t('settings.about.copyright', { startYear: 2018, currentYear: year })}{' '}
            <Link href={`https://github.com/${repo}/graphs/contributors`}>{t('app.author')}</Link>.{' '}
            {t('settings.about.license')}.{' '}
            <Link href={PRIVACY_URL}>{t('welcome.privacy.policy_link')}</Link>
          </span>
        </div>
      </div>

      <Group>
        <Row
          title={t('settings.about.support.title')}
          description={t('settings.about.support.description')}
        >
          <Button
            type="linkButton"
            href={`https://github.com/sponsors/${ORG_NAME}`}
            icon={<HandHeartIcon />}
            label={t('settings.about.support.donate')}
          />
        </Row>

        <Row title={t('settings.about.contact.title')}>
          <Button
            type="linkButton"
            href="https://muetab.com/contact"
            icon={<ContactIcon />}
            label={t('settings.about.contact.form')}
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
        </Row>

        <Row
          title={t('settings.about.resources_used.title')}
          description={
            <>
              <Link href="https://www.pexels.com">Pexels</Link>,{' '}
              <Link href="https://unsplash.com">Unsplash</Link> (
              {t('settings.about.resources_used.bg_images')})
            </>
          }
        />
      </Group>

      {(
        [
          ['contributors', credits.contributors],
          ['supporters', credits.sponsors],
        ] as const
      ).map(([key, people]) => (
        <Group key={key} title={t(`settings.about.${key}`)} description={loading}>
          {!loading && (
            <div className="flex flex-wrap gap-2 p-4">
              {people ? (
                <Avatars people={people} />
              ) : (
                <span className={subtitleStyle}>{t('settings.about.no_supporters')}</span>
              )}
            </div>
          )}
        </Group>
      ))}

      {(
        [
          [
            'photographers',
            credits.photographers.map(({ name, count }) => ({
              name,
              detail: t('settings.about.image_count', { count }),
            })),
          ],
          ['curators', credits.curators.map((name) => ({ name, detail: null }))],
        ] as const
      ).map(([key, items]) => (
        <Group key={key} title={t(`settings.about.${key}`)} description={loading}>
          {!loading && (
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-2 p-4 text-[14px]">
              {items.map(({ name, detail }) => (
                <li key={name} className="truncate">
                  {name} {detail && <span className="text-muted-foreground">{detail}</span>}
                </li>
              ))}
            </ul>
          )}
        </Group>
      ))}
    </>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { BiDonateHeart } from 'react-icons/bi';
import { FaDiscord } from 'react-icons/fa';
import { MdContactPage, MdEmail } from 'react-icons/md';
import { SiX } from 'react-icons/si';
import logo from '@/assets/icons/mue_about.png';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { rowClass } from '@/components/settings/settings-item';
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
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import others from '@/features/settings/other-contributors.json';
import { linkStyle, subtitleStyle, titleStyle } from '@/components/classes';

const repo = `${ORG_NAME}/${REPO_NAME}`;
const year = new Date().getFullYear();
const row = cn(rowClass, 'flex-col items-start');
const avatars =
  'flex flex-wrap gap-[15px] [&_img]:h-auto [&_img]:w-[75px] [&_img]:animate-[fadeIn_0.5s_ease-in-out_forwards] [&_img]:rounded-[12px] [&_img]:opacity-0';
const person = 'text-[16px] text-glass-foreground';

type Person = { login: string; avatar: string };
type Credits = {
  contributors: Person[];
  sponsors: Person[] | null;
  photographers: { name: string; count: number }[];
  curators: string[];
};

const empty: Credits = { contributors: [], sponsors: [], photographers: [], curators: [] };

const newer = (latest: string) =>
  Number(VERSION.replaceAll('.', '')) < Number(latest.replaceAll('.', ''));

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
      <div className="relative grid">
        <Link href={`https://github.com/${login}`}>
          <img draggable={false} src={avatar} alt={login} />
        </Link>
      </div>
    </Hint>
  ));
}

export function About() {
  const t = useT();
  const offline = useSetting('offlineMode') || navigator.onLine === false;
  const [credits, setCredits] = useState(empty);
  const [status, setStatus] = useState<{ update: string; loading: string | null } | null>(null);

  useEffect(() => {
    if (offline) return;
    const controller = new AbortController();
    const get = async (url: string) => (await fetch(url, { signal: controller.signal })).json();

    (async () => {
      try {
        const [releases, contributors, sponsors, photographers, curators] = await Promise.all([
          get(`${GITHUB_URL}/repos/${repo}/releases`),
          get(`${GITHUB_URL}/repos/${repo}/contributors`),
          get(`${SPONSORS_URL}/list`),
          get(`${API_URL}/images/photographers`),
          get(`${API_URL}/marketplace/curators`),
        ]);
        const latest: string = releases[0].tag_name;

        setCredits({
          contributors: [
            ...contributors
              .filter(({ login }: { login: string }) => !login.includes('bot'))
              .map(({ login, id }: { login: string; id: number }) => ({
                login,
                avatar: `https://avatars.githubusercontent.com/u/${id}?s=128`,
              })),
            ...others.map(({ login, avatar_url }) => ({ login, avatar: `${avatar_url}&s=128` })),
          ],
          sponsors: sponsors.sponsors.length
            ? sponsors.sponsors.map(({ handle, avatar }: { handle: string; avatar: string }) => ({
                login: handle,
                avatar: `${avatar.split('?')[0]}?s=128`,
              }))
            : null,
          photographers,
          curators: curators.data,
        });
        setStatus({
          update: newer(latest)
            ? `${t('modals.main.settings.sections.about.version.update_available')}: ${latest}`
            : t('modals.main.settings.sections.about.version.no_update'),
          loading: null,
        });
      } catch {
        if (controller.signal.aborted) return;
        setStatus({
          update: t('modals.main.settings.sections.about.version.error.title'),
          loading: t('modals.main.settings.sections.about.version.error.description'),
        });
      }
    })();

    return () => controller.abort();
  }, [offline, t]);

  const offlineText = t('modals.main.marketplace.offline.description');
  const { update, loading } = offline
    ? { update: offlineText, loading: offlineText }
    : (status ?? {
        update: t('modals.main.settings.sections.about.version.checking_update'),
        loading: t('modals.main.loading'),
      });

  return (
    <div>
      <div className={cn(rowClass, 'justify-center')}>
        <div className="flex flex-col gap-[5px]">
          <img
            draggable={false}
            className="mt-[calc(1rem-15px)] mb-4 h-[100px] w-auto self-center"
            src={logo}
            alt={t('common.alt_text.logo')}
          />
          <div className="flex flex-col text-center">
            <span className={titleStyle}>{t('branding.name')}</span>
            <span className={subtitleStyle}>
              {t('modals.main.settings.sections.about.version.title')} {VERSION}
            </span>
            <span className={subtitleStyle}>({update})</span>
          </div>
          <div>
            <span className={subtitleStyle}>
              {t('modals.main.settings.sections.about.copyright', {
                startYear: 2018,
                currentYear: year,
              })}{' '}
              <Link href={`https://github.com/${repo}/graphs/contributors`}>
                {t('modals.main.settings.sections.about.authors')}
              </Link>
            </span>
          </div>
          <span className={subtitleStyle}>{t('modals.main.settings.sections.about.license')}</span>
          <span className={subtitleStyle}>
            <Link href={PRIVACY_URL}>
              {t('modals.welcome.sections.privacy.links.privacy_policy')}
            </Link>
          </span>
        </div>
      </div>

      <div className={row}>
        <span className={cn(titleStyle, 'mb-[1em]')}>
          {t('modals.main.settings.sections.about.contact_us')}
        </span>
        <div className="flex gap-[15px] [&_a]:no-underline">
          <Button
            type="linkButton"
            href="https://muetab.com/contact"
            icon={<MdContactPage />}
            label={t('modals.main.settings.sections.about.form_button')}
          />
          <Button
            type="linkIconButton"
            href={`mailto:${EMAIL}`}
            icon={<MdEmail />}
            tooltipTitle={t('modals.main.settings.sections.about.social.email')}
          />
          <Button
            type="linkIconButton"
            href={`https://x.com/${TWITTER_HANDLE}`}
            icon={<SiX />}
            tooltipTitle={t('modals.main.settings.sections.about.social.twitter')}
          />
          <Button
            type="linkIconButton"
            href={`https://discord.gg/${DISCORD_SERVER}`}
            icon={<FaDiscord />}
            tooltipTitle={t('modals.main.settings.sections.about.social.discord')}
          />
        </div>
      </div>

      <div className={row}>
        <span className={titleStyle}>{t('modals.main.settings.sections.about.support_mue')}</span>
        <p>{t('modals.main.settings.sections.about.support_subtitle')}</p>
        <div className="flex gap-[15px] [&_a]:no-underline">
          <Button
            type="linkButton"
            href={`https://github.com/sponsors/${ORG_NAME}`}
            icon={<BiDonateHeart />}
            label={t('modals.main.settings.sections.about.support_donate')}
          />
        </div>
      </div>

      <div className={`${row} min-h-[70px]`}>
        <span className={titleStyle}>
          {t('modals.main.settings.sections.about.resources_used.title')}
        </span>
        <span className={subtitleStyle}>
          <Link href="https://www.pexels.com">Pexels</Link>,{' '}
          <Link href="https://unsplash.com">Unsplash</Link> (
          {t('modals.main.settings.sections.about.resources_used.bg_images')})
        </span>
      </div>

      <div className={row}>
        <span className={titleStyle}>{t('modals.main.settings.sections.about.contributors')}</span>
        <p>{loading}</p>
        <div className={avatars}>
          <Avatars people={credits.contributors} />
        </div>
      </div>

      <div className={row}>
        <span className={titleStyle}>{t('modals.main.settings.sections.about.supporters')}</span>
        <p>{loading}</p>
        <div className={avatars}>
          {credits.sponsors ? (
            <Avatars people={credits.sponsors} />
          ) : (
            <p>{t('modals.main.settings.sections.about.no_supporters')}</p>
          )}
        </div>
      </div>

      <div className={`${row} min-h-2.5`}>
        <span className={titleStyle}>{t('modals.main.settings.sections.about.photographers')}</span>
        {loading && <p>{loading}</p>}
        <ul>
          {credits.photographers.map(({ name, count }) => (
            <li key={name} className={person}>
              {name}
              <span className="text-glass-muted">
                {' '}
                ({t('modals.main.settings.sections.about.image_count', { count })})
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className={`${row} min-h-2.5 border-b-0`}>
        <span className={titleStyle}>{t('modals.main.settings.sections.about.curators')}</span>
        {loading && <p>{loading}</p>}
        <ul>
          {credits.curators.map((name) => (
            <li key={name} className={person}>
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default About;

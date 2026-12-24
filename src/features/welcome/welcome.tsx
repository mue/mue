import { useState, type ChangeEvent } from 'react';
import { siDiscord, siGithub, siX } from 'simple-icons';

import logo from '@/assets/icons/mue_about.png';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import { DISCORD_SERVER, ORG_NAME, TWITTER_HANDLE } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';

const continueStyle = {
  minWidth: 120,
  padding: '0.75rem 2rem',
  fontSize: '1rem',
  borderRadius: 10,
};

type Props = { modalClose: () => void; modalSkip: () => void };

const links = [
  [`https://discord.gg/${DISCORD_SERVER}`, siDiscord, 'Discord'],
  [`https://github.com/${ORG_NAME}`, siGithub, 'GitHub'],
  [`https://x.com/${TWITTER_HANDLE}`, siX, 'X'],
] as const;

function Welcome({ modalClose, modalSkip }: Props) {
  const t = useT();
  const [name, setName] = useState('');

  const changeName = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;

    setName(value);
    setSetting('greeting.name', value.trim());
  };

  return (
    <div className="relative box-border flex h-[80vh] w-[clamp(60vw,1200px,90vw)] px-6 flex-col items-center justify-center bg-background text-glass-foreground">
      <div className="mb-12">
        <img
          src={logo}
          alt={t('common.alt_text.logo')}
          className="absolute top-[50px] left-1/2 h-auto w-[50px] -translate-x-1/2"
          draggable={false}
        />
      </div>

      <div className="mb-12 flex w-full max-w-[400px] flex-col items-center gap-4">
        <label htmlFor="welcome-name" className="text-[1rem] font-normal opacity-70">
          {t('welcome.intro.name_label')}
        </label>

        <input
          id="welcome-name"
          type="text"
          value={name}
          onChange={changeName}
          onKeyDown={(event) => event.key === 'Enter' && modalClose()}
          placeholder={t('welcome.intro.name_placeholder')}
          autoFocus
          className="box-border w-full rounded-[12px] border border-solid border-white/10 bg-white/3 px-6 py-4 text-center text-[1.1rem] text-inherit transition-all duration-200 [font-family:inherit] placeholder:opacity-40 focus:border-[rgba(210,26,17,0.5)] focus:bg-white/5 focus:shadow-[0_0_0_3px_rgba(210,26,17,0.1)] focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-8">
        <button
          type="button"
          onClick={modalSkip}
          className="cursor-pointer border-0 bg-transparent px-4 py-3 text-[1rem] text-inherit opacity-60 transition-opacity duration-200 [font-family:inherit] hover:opacity-100"
        >
          {t('welcome.buttons.skip')}
        </button>

        <Button
          type="primary"
          label={t('welcome.buttons.continue')}
          onClick={modalClose}
          style={continueStyle}
        />
      </div>

      <p className="mt-10 mb-0 text-center text-[1rem] opacity-70">
        {t('welcome.intro.menu_hint')}
      </p>

      <div className="absolute bottom-8 flex flex-col items-center gap-1 text-[1rem] font-light opacity-40">
        <div className="flex gap-2">
          {links.map(([href, icon, label]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="font-medium text-glass-foreground no-underline transition-all duration-200 hover:scale-110 hover:text-[#ff5c25]"
            >
              <BrandIcon icon={icon} />
            </a>
          ))}
        </div>

        <span>© {t('app.author')}</span>
      </div>
    </div>
  );
}

export default Welcome;

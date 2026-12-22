import { useEffect, useState, type ComponentType } from 'react';
import { FaDiscord, FaGithub } from 'react-icons/fa';
import { MdOpenInNew, MdOutlineWavingHand } from 'react-icons/md';
import example1 from 'assets/welcome-images/example1.webp';
import example2 from 'assets/welcome-images/example2.webp';
import example3 from 'assets/welcome-images/example3.webp';
import example4 from 'assets/welcome-images/example4.webp';
import { DISCORD_SERVER, ORG_NAME, REPO_NAME } from 'config/constants';
import { useT } from 'contexts';
import { Step, standardButton } from '../Step';

const examples = [example1, example2, example3, example4];
const intro = 'modals.welcome.sections.intro';

type NoticeProps = { icon: ComponentType; title: string; subtitle: string; link?: string };

function Notice({ icon: Icon, title, subtitle, link }: NoticeProps) {
  const t = useT();

  return (
    <div className="flex flex-row items-center gap-[25px] rounded-[12px] bg-modal p-[25px]">
      <div className="grid size-[50px] shrink-0 place-items-center rounded-full bg-[linear-gradient(238.7deg,#ff5c25_13.8%,#d21a11_49.49%,#ff456e_87.48%)] text-center text-[24px] text-[#f18d91]">
        <Icon />
      </div>
      <div className="flex flex-col">
        <span className="title">{title}</span>
        <span className="subtitle">{subtitle}</span>
      </div>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className={`${standardButton} ms-auto px-5 no-underline`}
        >
          <MdOpenInNew />
          {t(`${intro}.notices.github_open`)}
        </a>
      )}
    </div>
  );
}

export function Intro() {
  const t = useT();
  const [example, setExample] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setExample((current) => (current + 1) % examples.length), 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Step title={t(`${intro}.title`)}>
      <div className="flex flex-col">
        <img
          src={examples[example]}
          alt={t('common.alt_text.example_setup')}
          draggable={false}
          className="max-w-3/5 rounded-[10px_10px_10px_0]"
        />
        <span className="w-fit rounded-[0_0_10px_10px] bg-modal-active px-5 py-2 tracking-[2px]">
          #shareyourmue
        </span>
      </div>
      <Notice
        icon={MdOutlineWavingHand}
        title={t(`${intro}.title`)}
        subtitle={t(`${intro}.description`)}
      />
      <Notice
        icon={FaDiscord}
        title={t(`${intro}.notices.discord_title`)}
        subtitle={t(`${intro}.notices.discord_description`)}
        link={`https://discord.gg/${DISCORD_SERVER}`}
      />
      <Notice
        icon={FaGithub}
        title={t(`${intro}.notices.github_title`)}
        subtitle={t(`${intro}.notices.github_description`)}
        link={`https://github.com/${ORG_NAME}/${REPO_NAME}`}
      />
    </Step>
  );
}

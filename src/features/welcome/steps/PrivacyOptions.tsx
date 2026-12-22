import { MdOutlineOpenInNew } from 'react-icons/md';
import { Checkbox } from 'components/Form/Settings';
import { ORG_NAME, PRIVACY_URL } from 'config/constants';
import { useT } from 'contexts';
import { Step } from '../Step';

const privacy = 'modals.welcome.sections.privacy';
const link = 'link flex! flex-row items-center gap-[15px]!';

export function PrivacyOptions() {
  const t = useT();

  return (
    <Step title={t(`${privacy}.title`)} subtitle={t(`${privacy}.description`)}>
      <Checkbox
        name="offlineMode"
        text={t('modals.main.settings.sections.advanced.offline_mode')}
        element=".other"
      />
      <span className="subtitle">{t(`${privacy}.offline_mode_description`)}</span>
      <span className="title">{t(`${privacy}.links.title`)}</span>
      <a className={link} href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">
        {t(`${privacy}.links.privacy_policy`)}
        <MdOutlineOpenInNew />
      </a>
      <a
        className={link}
        href={`https://github.com/${ORG_NAME}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t(`${privacy}.links.source_code`)}
        <MdOutlineOpenInNew />
      </a>
    </Step>
  );
}

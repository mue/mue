import { useT } from 'contexts';
import './preview.scss';

export function Preview({ setup }: { setup: () => void }) {
  const t = useT();
  return (
    <div className="preview-mode">
      <span className="title">{t('modals.main.settings.reminder.title')}</span>
      <span className="subtitle">{t('modals.welcome.preview.description')}</span>
      <button type="button" onClick={setup}>
        {t('modals.welcome.preview.continue')}
      </button>
    </div>
  );
}

export default Preview;

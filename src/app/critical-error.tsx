import { useState } from 'react';
import { captureException } from '@sentry/react';
import { t } from '@/lib/i18n';

type Props = { error: unknown; details?: string };

export function CriticalError({ error, details }: Props) {
  const [reported, setReported] = useState(false);

  const report = () => {
    captureException(error);
    setReported(true);
  };

  return (
    <div className="criticalError">
      <div className="criticalError-message">
        <h1>{t('app.critical_error.title')}</h1>
        <p>{t('app.critical_error.message')}</p>
        {details && (
          <details style={{ marginTop: '1rem', opacity: 0.7 }}>
            <summary>{t('app.critical_error.details')}</summary>
            <pre style={{ marginTop: '0.5rem', fontSize: '0.9em' }}>{details}</pre>
          </details>
        )}
        <div className="criticalError-actions">
          {reported ? (
            <p>{t('app.critical_error.sent_successfully')}</p>
          ) : (
            <button type="button" onClick={report}>
              {t('app.critical_error.report_button')}
            </button>
          )}
          <a href="https://discord.gg/zv8C9F8" target="_blank" rel="noreferrer">
            {t('app.critical_error.support_discord')}
          </a>
        </div>
      </div>
    </div>
  );
}

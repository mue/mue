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
        <h1>{t('error_boundary.title')}</h1>
        <p>{t('error_boundary.message')}</p>
        {details && (
          <details style={{ marginTop: '1rem', opacity: 0.7 }}>
            <summary>{t('error_boundary.details')}</summary>
            <pre style={{ marginTop: '0.5rem', fontSize: '0.9em' }}>{details}</pre>
          </details>
        )}
        <div className="criticalError-actions">
          {reported ? (
            <p>{t('error_boundary.sent_successfully')}</p>
          ) : (
            <button type="button" onClick={report}>
              {t('error_boundary.report_button')}
            </button>
          )}
          <a href="https://discord.gg/zv8C9F8" target="_blank" rel="noreferrer">
            {t('error_boundary.support_discord')}
          </a>
        </div>
      </div>
    </div>
  );
}

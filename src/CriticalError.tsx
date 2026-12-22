import { useState } from 'react';
import { captureException } from '@sentry/react';
import variables from 'config/variables';

type I18n = { getMessage?: (locale: string, key: string) => string };

const message = (key: string, fallback: string) =>
  (variables.language as I18n).getMessage?.(variables.languagecode, `error_boundary.${key}`) ??
  fallback;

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
        <h1>{message('title', 'An error occurred')}</h1>
        <p>{message('message', 'Something went wrong. Please try refreshing the page.')}</p>
        {details && (
          <details style={{ marginTop: '1rem', opacity: 0.7 }}>
            <summary>{message('details', 'Error details')}</summary>
            <pre style={{ marginTop: '0.5rem', fontSize: '0.9em' }}>{details}</pre>
          </details>
        )}
        <div className="criticalError-actions">
          {reported ? (
            <p>{message('sent_successfully', 'Report sent successfully')}</p>
          ) : (
            <button type="button" onClick={report}>
              {message('report_button', 'Report Error')}
            </button>
          )}
          <a href="https://discord.gg/zv8C9F8" target="_blank" rel="noreferrer">
            {message('support_discord', 'Get Support on Discord')}
          </a>
        </div>
      </div>
    </div>
  );
}

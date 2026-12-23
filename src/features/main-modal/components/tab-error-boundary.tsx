import { captureException } from '@sentry/react';
import { Component, useState, type ReactNode } from 'react';
import { MdErrorOutline, MdRefresh } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { emptyItems, emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

function Fallback({ error }: { error: unknown }) {
  const t = useT();
  const [reported, setReported] = useState(false);

  return (
    <div className={emptyItems}>
      <div className={emptyNewMessage}>
        <MdErrorOutline />
        <span className={titleStyle}>{t('modals.main.error_boundary.title')}</span>
        <span className={subtitleStyle}>{t('modals.main.error_boundary.message')}</span>
        <div className="flex flex-row items-center gap-[30px]">
          {reported ? (
            <span className={subtitleStyle}>{t('modals.main.error_boundary.sent')}</span>
          ) : (
            <Button
              type="settings"
              icon={<MdErrorOutline />}
              label={t('modals.main.error_boundary.report_error')}
              onClick={() => {
                captureException(error);
                setReported(true);
              }}
            />
          )}
          <Button
            type="settings"
            icon={<MdRefresh />}
            label={t('modals.main.error_boundary.refresh')}
            onClick={() => window.location.reload()}
          />
        </div>
      </div>
    </div>
  );
}

type Props = { children?: ReactNode };
type State = { error: unknown; failed: boolean };

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, failed: false };

  static getDerivedStateFromError(error: unknown): State {
    console.error(error);
    return { error, failed: true };
  }

  override render() {
    return this.state.failed ? <Fallback error={this.state.error} /> : this.props.children;
  }
}

export default ErrorBoundary;

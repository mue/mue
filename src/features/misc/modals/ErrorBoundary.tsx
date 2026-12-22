import { captureException } from '@sentry/react';
import { Component, useState, type ComponentType, type ReactNode } from 'react';
import { MdErrorOutline, MdRefresh } from 'react-icons/md';
import { Button as LegacyButton } from 'components/Elements';
import { useT } from 'contexts';

const Button = LegacyButton as ComponentType<{
  type: string;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}>;

const section = 'modals.main.error_boundary';

function Fallback({ error }: { error: unknown }) {
  const t = useT();
  const [reported, setReported] = useState(false);

  return (
    <div className="emptyItems">
      <div className="emptyNewMessage">
        <MdErrorOutline />
        <span className="title">{t(`${section}.title`)}</span>
        <span className="subtitle">{t(`${section}.message`)}</span>
        <div className="buttonsRow">
          {reported ? (
            <span className="subtitle">{t(`${section}.sent`)}</span>
          ) : (
            <Button
              type="settings"
              icon={<MdErrorOutline />}
              label={t(`${section}.report_error`)}
              onClick={() => {
                captureException(error);
                setReported(true);
              }}
            />
          )}
          <Button
            type="settings"
            icon={<MdRefresh />}
            label={t(`${section}.refresh`)}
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

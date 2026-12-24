import { SENTRY_DSN } from '@/config/constants';

export async function reportError(error: unknown) {
  const { captureException, getClient, init } = await import('@sentry/react');

  if (!getClient()) {
    init({
      dsn: SENTRY_DSN,
      defaultIntegrations: false,
      dataCollection: { userInfo: false },
    });
  }

  captureException(error);
}

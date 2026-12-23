import { useRouteError } from 'react-router';
import { CriticalError } from '@/app/critical-error';

export function ErrorElement() {
  const error = useRouteError();
  console.error('Route error:', error);
  return (
    <CriticalError error={error} details={error instanceof Error ? error.message : undefined} />
  );
}

export default ErrorElement;

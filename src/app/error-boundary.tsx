import { Component, type ErrorInfo, type ReactNode } from 'react';
import { CriticalError } from '@/app/critical-error';

type Props = { children: ReactNode };
type State = { error: unknown; caught: boolean };

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, caught: false };

  static getDerivedStateFromError(error: unknown): State {
    return { error, caught: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error boundary caught an error:', error, info);
  }

  override render() {
    return this.state.caught ? <CriticalError error={this.state.error} /> : this.props.children;
  }
}

export default ErrorBoundary;

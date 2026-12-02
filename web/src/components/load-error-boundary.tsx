import { Component, type ReactNode } from 'react';
import { ErrorBanner } from './error-banner';

interface LoadErrorBoundaryProps {
  title: string;
  onRetry: () => void;
  children: ReactNode;
}

// Catches a part of the page that failed to load, so the rest of the page stays. React has no hook
// for this, so it has to be a class.
export class LoadErrorBoundary extends Component<LoadErrorBoundaryProps, { hasFailed: boolean }> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    if (this.state.hasFailed) {
      return (
        <ErrorBanner
          title={this.props.title}
          message="It did not load. Check the connection."
          onRetry={this.props.onRetry}
        />
      );
    }
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ProblemPanel } from '@/app/ProblemPanel';
import { COPY } from '@/ui/copy';

/** Catches an error in any screen. Without it, the player sees an empty page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('A screen failed.', error, info.componentStack);
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="screen screen--centre">
        <ProblemPanel message={COPY.crash} details={null} />
      </div>
    );
  }
}

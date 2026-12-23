import { Component, type ErrorInfo, type ReactNode } from 'react';
import { COPY } from '@/ui/copy';

const C = COPY.crash;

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
        <section className="panel" role="alert">
          <h1>{C.title}</h1>
          <p>{C.help}</p>
          <button type="button" className="button" onClick={() => window.location.reload()}>
            {C.reload}
          </button>
        </section>
      </div>
    );
  }
}

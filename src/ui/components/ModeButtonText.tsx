import type { ReactNode } from 'react';

/** The name of a free game, and one short line that says what you do in it. */
export function ModeButtonText({ children, help }: { children: ReactNode; help: string }) {
  return (
    <span className="mode-button__text">
      <span className="mode-button__name">{children}</span>
      <span className="mode-button__help">{help}</span>
    </span>
  );
}

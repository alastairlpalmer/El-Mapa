import { useEffect, type RefObject } from 'react';

/** Turns off everything outside `dialog`. Returns a function that turns it on again. */
function turnOffBehind(dialog: HTMLElement | null): () => void {
  const turnedOff: HTMLElement[] = [];
  const root = document.getElementById('root') ?? document.body;
  for (let node = dialog; node && node !== root; node = node.parentElement) {
    for (const other of node.parentElement?.children ?? []) {
      if (other === node || !(other instanceof HTMLElement) || other.inert) continue;
      other.inert = true;
      turnedOff.push(other);
    }
  }
  return () => {
    for (const element of turnedOff) element.inert = false;
  };
}

/**
 * While a dialog is open, everything behind it is off for the keyboard and for
 * screen readers. At the end, the focus goes back to where it was.
 * Give it the outer element of the dialog.
 */
export function useModal(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const before = document.activeElement;
    const turnOn = turnOffBehind(ref.current);
    return () => {
      turnOn();
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, [ref]);
}

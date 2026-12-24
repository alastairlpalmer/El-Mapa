import { useEffect } from 'react';

/** The keys that move the focus. "Enter" and letters do not count: they also answer a task. */
const MOVE_KEYS = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Marks the page with `data-input`, so that the focus ring shows only to keyboard players. */
export function useInputMode(): void {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.input = 'pointer';
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLInputElement && event.key !== 'Tab';
      if (MOVE_KEYS.has(event.key) && !typing) root.dataset.input = 'keyboard';
    };
    const onPointer = () => {
      root.dataset.input = 'pointer';
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
      delete root.dataset.input;
    };
  }, []);
}

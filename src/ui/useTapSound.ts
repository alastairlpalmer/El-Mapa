import { useEffect } from 'react';
import { playSound } from '@/ui/sfx';

/** A soft tap for every button. Voice buttons are silent, because the voice is their sound. */
export function useTapSound(): void {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
      if (button.dataset.audio || button.classList.contains('token')) return;
      playSound(button.classList.contains('coin') ? 'coin' : 'tap');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}

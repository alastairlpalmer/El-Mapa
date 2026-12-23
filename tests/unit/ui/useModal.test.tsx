import { cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useModal } from '@/ui/useModal';

afterEach(cleanup);

function Dialog() {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref);
  return <div ref={ref} data-testid="dialog" />;
}

describe('useModal', () => {
  it('turns off everything behind the dialog, and gives the focus back', () => {
    const screen = (open: boolean) => (
      <div>
        <button data-testid="opener">Open</button>
        <section>
          <p data-testid="near">Text</p>
          {open && <Dialog />}
        </section>
      </div>
    );
    const { rerender, getByTestId } = render(screen(false));
    getByTestId('opener').focus();
    rerender(screen(true));
    expect(getByTestId('opener').inert).toBe(true);
    expect(getByTestId('near').inert).toBe(true);
    expect(getByTestId('dialog').inert).toBeFalsy();
    expect(getByTestId('dialog').parentElement?.inert).toBeFalsy();
    getByTestId('opener').blur();

    rerender(screen(false));
    expect(getByTestId('opener').inert).toBe(false);
    expect(document.activeElement).toBe(getByTestId('opener'));
  });
});

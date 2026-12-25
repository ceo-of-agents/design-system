import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { getFocusable, useFocusTrap, useInertBackground } from './focus-trap';

function Trap({ onExit }: { onExit?: () => void }) {
  const [active, setActive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useInertBackground(root, active);
  useFocusTrap(root, { active });
  return (
    <div>
      <button type="button" onClick={() => setActive(true)}>
        Start
      </button>
      {active ? (
        <div ref={root} tabIndex={-1} data-testid="root">
          <button type="button">One</button>
          <button type="button" disabled>
            Disabled
          </button>
          <button type="button" tabIndex={-1}>
            Skipped
          </button>
          <button type="button" onClick={() => { setActive(false); onExit?.(); }}>
            Two
          </button>
        </div>
      ) : null}
    </div>
  );
}

describe('focus trap helper', () => {
  it('lists only tabbable controls', () => {
    render(
      <div data-testid="root">
        <button type="button">A</button>
        <button type="button" disabled>B</button>
        <button type="button" tabIndex={-1}>C</button>
        <div hidden><button type="button">D</button></div>
        <input type="hidden" />
        <a href="#x">E</a>
      </div>,
    );
    expect(getFocusable(screen.getByTestId('root')).map((el) => el.textContent)).toEqual(['A', 'E']);
  });

  it('lists a summary, and nothing inside a closed details', () => {
    render(
      <div data-testid="root">
        <details>
          <summary>Closed</summary>
          <button type="button">Hidden</button>
          <details open>
            <summary>Deeper</summary>
          </details>
        </details>
        <details open>
          <summary>Open</summary>
          <button type="button">Shown</button>
        </details>
      </div>,
    );
    expect(getFocusable(screen.getByTestId('root')).map((el) => el.textContent)).toEqual(['Closed', 'Open', 'Shown']);
  });

  it('moves focus in, cycles Tab, and gives focus back', async () => {
    const user = userEvent.setup();
    render(<Trap />);
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'One' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Two' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'One' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Two' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Two' }));
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus();
  });

  it('marks the rest of the page inert and restores it', async () => {
    const user = userEvent.setup();
    const outside = document.createElement('div');
    document.body.appendChild(outside);
    const keep = document.createElement('div');
    keep.setAttribute('inert', '');
    document.body.appendChild(keep);
    const { container } = render(<Trap />);
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(outside).toHaveAttribute('inert');
    expect(container).not.toHaveAttribute('inert'); // the trap lives in this tree
    await user.click(screen.getByRole('button', { name: 'Two' }));
    expect(outside).not.toHaveAttribute('inert');
    expect(keep).toHaveAttribute('inert'); // an element that was already inert stays so
    outside.remove();
    keep.remove();
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import { Tooltip } from './Tooltip';

const wait = () => act(() => void vi.advanceTimersByTime(1000));
const open = (c: HTMLElement) => Array.from(c.querySelectorAll('[role="tooltip"]:not([hidden])')).map((t) => t.textContent);
/** React derives enter and leave from `mouseout` between two elements, and from `mouseover` only when coming from outside. */
const move = (from: Element, to: Element) =>
  from === document.body ? fireEvent.mouseOver(to, { relatedTarget: from }) : fireEvent.mouseOut(from, { relatedTarget: to });

function Nested({ inner = true }: { inner?: boolean }) {
  return (
    <Tooltip content="About Sam" delay={10}>
      <div tabIndex={0} data-testid="card">
        card
        {inner ? (
          <Tooltip content="Chat: Sam" delay={10}>
            <button type="button">icon</button>
          </Tooltip>
        ) : null}
      </div>
    </Tooltip>
  );
}

describe('Tooltip inside a tooltip', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('closes the outer one while the pointer is on the inner trigger, and opens it again after its delay', () => {
    const { container } = render(<Nested />);
    const card = screen.getByTestId('card');
    const icon = screen.getByRole('button');
    move(document.body, card);
    wait();
    expect(open(container)).toEqual(['About Sam']);
    move(card, icon);
    expect(open(container)).toEqual([]);
    wait();
    expect(open(container)).toEqual(['Chat: Sam']);
    move(icon, card);
    expect(open(container)).not.toContain('About Sam');
    wait();
    expect(open(container)).toEqual(['About Sam']);
  });

  it('never opens the outer one when the pointer enters straight on the inner trigger, or leaves from it', () => {
    const { container } = render(<Nested />);
    const icon = screen.getByRole('button');
    move(document.body, icon);
    wait();
    expect(open(container)).toEqual(['Chat: Sam']);
    move(icon, document.body);
    wait();
    expect(open(container)).toEqual([]);
  });

  it('closes the outer one while the focus is on the inner trigger, and opens it when focus is back', () => {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':focus-visible' ? true : matches.call(this, selector);
    });
    const { container } = render(<Nested />);
    const card = screen.getByTestId('card');
    const icon = screen.getByRole('button');
    act(() => card.focus());
    wait();
    expect(open(container)).toEqual(['About Sam']);
    act(() => icon.focus());
    wait();
    expect(open(container)).toEqual(['Chat: Sam']);
    move(document.body, card);
    wait();
    expect(open(container)).toEqual(['Chat: Sam']);
    move(card, document.body);
    act(() => card.focus());
    wait();
    expect(open(container)).toEqual(['About Sam']);
  });

  it('gives the outer one back when the inner trigger goes away', () => {
    const { container, rerender } = render(<Nested />);
    const card = screen.getByTestId('card');
    move(document.body, screen.getByRole('button'));
    rerender(<Nested inner={false} />);
    wait();
    expect(open(container)).toEqual(['About Sam']);
    expect(card).toBeInTheDocument();
  });
});

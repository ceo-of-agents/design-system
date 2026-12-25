import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tooltip } from './Tooltip';
import { expectNoA11yViolations } from '../_internal/axe';

function setup(props: Partial<React.ComponentProps<typeof Tooltip>> = {}) {
  return render(
    <Tooltip content="Archive this thread" delay={40} {...props}>
      <button type="button">Archive</button>
    </Tooltip>,
  );
}

describe('Tooltip', () => {
  afterEach(() => void vi.useRealTimers());

  it('starts hidden and is not linked to the trigger when it only repeats the name', () => {
    setup();
    const button = screen.getByRole('button', { name: 'Archive' });
    expect(button).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('links to the trigger with aria-describedby when it adds a shortcut, or when asked', () => {
    const { unmount } = setup({ shortcut: 'Cmd+E' });
    const button = screen.getByRole('button', { name: 'Archive' });
    const id = button.getAttribute('aria-describedby')!;
    expect(document.getElementById(id)).toHaveAttribute('role', 'tooltip');
    unmount();
    setup({ describes: true, forceOpen: true });
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Archive this thread');
  });

  it('unmounted after both the pointer and the focus left, it leaves no timer behind', () => {
    vi.useFakeTimers();
    const { unmount } = setup();
    const button = screen.getByRole('button');
    fireEvent.mouseEnter(button.parentElement!);
    act(() => void vi.advanceTimersByTime(40));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.mouseLeave(button.parentElement!);
    fireEvent.focusOut(button);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows on hover only after the delay and hides on leave', async () => {
    const user = userEvent.setup({ delay: null });
    setup();
    await user.hover(screen.getByRole('button'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await screen.findByRole('tooltip');
    expect(screen.getByRole('tooltip')).toHaveTextContent('Archive this thread');
    await user.unhover(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('shows on keyboard focus, hides on Escape and on blur', async () => {
    const user = userEvent.setup({ delay: null });
    render(
      <div>
        <Tooltip content="Archive this thread" delay={40}>
          <button type="button">Archive</button>
        </Tooltip>
        <button type="button">Other</button>
      </div>,
    );
    await user.tab();
    await screen.findByRole('tooltip');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    await user.tab();
    await user.tab({ shift: true });
    await screen.findByRole('tooltip');
    await user.tab();
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  describe('focus that was not asked for', () => {
    const wait = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 120)));
    afterEach(() => vi.restoreAllMocks());

    function pair() {
      render(
        <div>
          <Tooltip content="Skills" delay={40}>
            <button type="button">Skills</button>
          </Tooltip>
          <button type="button">Other</button>
        </div>,
      );
      return screen.getByRole('button', { name: 'Skills' });
    }
    // What the browser sends when the window is deactivated and activated again: the trigger stays `activeElement`.
    const leaveWindow = (button: HTMLElement) => fireEvent.focusOut(button);
    const backToWindow = (button: HTMLElement) => fireEvent.focusIn(button);

    it('closes when the window is deactivated and does not reopen when it comes back', async () => {
      const user = userEvent.setup({ delay: null });
      const button = pair();
      await user.tab();
      await screen.findByRole('tooltip');
      expect(button).toHaveFocus();
      leaveWindow(button);
      await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
      backToWindow(button);
      await wait();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      // Every later activation too.
      leaveWindow(button);
      backToWindow(button);
      await wait();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('opens on a real focus after the focus left the trigger', async () => {
      const user = userEvent.setup({ delay: null });
      const button = pair();
      await user.tab();
      await screen.findByRole('tooltip');
      leaveWindow(button);
      backToWindow(button);
      await user.tab();
      await user.tab({ shift: true });
      expect(button).toHaveFocus();
      await screen.findByRole('tooltip');
    });

    it('opens on a real focus when the window came back without focusing the trigger', async () => {
      const user = userEvent.setup({ delay: null });
      const button = pair();
      await user.tab();
      await screen.findByRole('tooltip');
      leaveWindow(button);
      // The focus was moved while the window was away: the next focus comes from another control.
      fireEvent.focusIn(button, { relatedTarget: screen.getByRole('button', { name: 'Other' }) });
      await screen.findByRole('tooltip');
    });

    it('does not open when code focuses the trigger after a pointer interaction', async () => {
      const matches = Element.prototype.matches;
      vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
        return selector === ':focus-visible' ? false : matches.call(this, selector);
      });
      const button = pair();
      act(() => button.focus());
      await wait();
      expect(button).toHaveFocus();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });

  it('stays open while the pointer is over the tooltip itself', async () => {
    const user = userEvent.setup({ delay: null });
    setup();
    await user.hover(screen.getByRole('button'));
    const tip = await screen.findByRole('tooltip');
    await user.hover(tip);
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('keeps an existing aria-describedby and supports placement and shortcut', () => {
    render(
      <Tooltip content="Archive" shortcut="E" placement="bottom">
        <button type="button" aria-describedby="note">
          Archive
        </button>
      </Tooltip>,
    );
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-describedby')).toMatch(/^note /);
    const tip = document.querySelector('[role="tooltip"]')!;
    expect(tip).toHaveClass('ds-tooltip--bottom');
    expect(tip).toHaveTextContent('Archive');
    expect(tip).toHaveTextContent('E');
  });

  describe('in the top layer', () => {
    const rect = (top: number, left: number, width: number, height: number) =>
      ({ top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
    // jsdom hides a `[popover]` it cannot open from role queries, so these read the element itself.
    const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]')!;
    let anchorRect = rect(0, 0, 0, 0);
    const showPopover = vi.fn();

    beforeEach(() => {
      anchorRect = rect(400, 400, 100, 36);
      showPopover.mockClear();
      // jsdom has neither the popover API nor layout.
      HTMLElement.prototype.showPopover = showPopover;
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        return this.getAttribute('role') === 'tooltip' ? rect(0, 0, 200, 30) : anchorRect;
      });
      vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
      vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    });
    afterEach(() => {
      vi.restoreAllMocks();
      delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover;
    });

    it('opens as a manual popover, placed beside the trigger, and keeps its place in the DOM', async () => {
      const user = userEvent.setup({ delay: null });
      setup();
      const tip = tooltip();
      expect(tip).not.toHaveAttribute('popover');
      await user.tab();
      await waitFor(() => expect(tip).toHaveAttribute('popover', 'manual'));
      expect(tip).not.toHaveAttribute('hidden');
      expect(showPopover).toHaveBeenCalledTimes(1);
      expect(tip.style.top).toBe('362px');
      expect(tip.style.left).toBe('350px');
      expect(tip.parentElement).toHaveClass('ds-tooltip-anchor');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(tip).not.toHaveAttribute('popover'));
      expect(tip).not.toHaveAttribute('style');
    });

    it('flips when there is no room, follows the trigger and stops when it unmounts', async () => {
      anchorRect = rect(0, 400, 100, 36);
      const cancel = vi.spyOn(window, 'cancelAnimationFrame');
      const { unmount } = setup({ forceOpen: true });
      const tip = tooltip();
      expect(tip).toHaveClass('ds-tooltip--bottom');
      expect(tip.style.top).toBe('44px');
      anchorRect = rect(400, 100, 100, 36);
      await waitFor(() => expect(tip.style.top).toBe('362px'));
      expect(tip).toHaveClass('ds-tooltip--top');
      unmount();
      expect(cancel).toHaveBeenCalled();
    });

    it('stays inside a dialog that holds its trigger', () => {
      render(
        <div role="dialog" aria-label="Archive">
          <Tooltip content="Kept in search" forceOpen>
            <button type="button">What happens?</button>
          </Tooltip>
        </div>,
      );
      const tip = tooltip();
      expect(screen.getByRole('dialog')).toContainElement(tip);
      expect(tip).toHaveAttribute('popover', 'manual');
    });
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = setup();
    await expectNoA11yViolations(container);
  });
});

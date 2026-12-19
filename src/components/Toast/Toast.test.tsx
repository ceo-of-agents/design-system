import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { Toast, ToastStack } from './Toast';
import type { ToastData } from './Toast';

afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it.each([
    ['plain', 'status'],
    ['success', 'status'],
    ['notice', 'status'],
    ['error', 'alert'],
  ] as const)('the %s toast is role %s', (tone, role) => {
    render(<Toast tone={tone}>Approved</Toast>);
    const toast = screen.getByRole(role);
    expect(toast).toHaveClass('ds-toast', `ds-toast--${tone}`);
    expect(toast).toHaveTextContent('Approved');
  });

  it('draws a mark only on success and error, and never on plain or notice', () => {
    const { rerender } = render(<Toast tone="plain">Saved</Toast>);
    expect(document.querySelector('.ds-toast__mark')).not.toBeInTheDocument();
    rerender(<Toast tone="notice">Acme: Nora handed over</Toast>);
    expect(document.querySelector('.ds-toast__mark')).not.toBeInTheDocument();
    rerender(<Toast tone="success">Approved</Toast>);
    expect(document.querySelector('.ds-toast__mark')).toBeInTheDocument();
    rerender(<Toast tone="error">Sync failed: no connection</Toast>);
    expect(document.querySelector('.ds-toast__mark')).toBeInTheDocument();
  });

  it('puts a heading on its own line and keeps the mark on the title line in CSS', () => {
    render(
      <Toast tone="success" heading="Approved">
        Saved to your org.
      </Toast>,
    );
    expect(screen.getByRole('status')).toHaveClass('ds-toast--titled');
    expect(document.querySelector('.ds-toast__title')).toHaveTextContent('Approved');
    const css = readFileSync(join(__dirname, 'Toast.css'), 'utf8');
    expect(css).toMatch(/\.ds-toast--titled \.ds-toast__mark\s*\{[^}]*align-self:\s*flex-start/);
    expect(css).toMatch(/\.ds-toast--titled \.ds-toast__close\s*\{[^}]*align-self:\s*flex-start/);
  });

  it('puts Undo in a ghost small button and Try again in a quiet small button', () => {
    const { rerender } = render(
      <Toast tone="success" actionLabel="Undo">
        Approved
      </Toast>,
    );
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveClass('ds-button--ghost', 'ds-button--sm');
    rerender(
      <Toast tone="error" actionLabel="Try again">
        Sync failed
      </Toast>,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveClass('ds-button--quiet', 'ds-button--sm');
  });

  it('runs the action, then dismisses', async () => {
    const calls: string[] = [];
    const user = userEvent.setup();
    render(
      <Toast actionLabel="Undo" onAction={() => calls.push('action')} onDismiss={() => calls.push('dismiss')}>
        Approved
      </Toast>,
    );
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(calls).toEqual(['action', 'dismiss']);
  });

  it('shows an icon button to dismiss when given a label', async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(
      <Toast tone="error" dismissLabel="Dismiss" onDismiss={onDismiss}>
        Sync failed
      </Toast>,
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toHaveClass('ds-icon-button--sm');
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('Toast timing', () => {
  it('dismisses after its duration and not before', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast duration={1000} onDismiss={onDismiss}>
        Saved
      </Toast>,
    );
    act(() => void vi.advanceTimersByTime(999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('stays at least the undo duration when it has an action', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast tone="success" actionLabel="Undo" duration={1000} onDismiss={onDismiss}>
        Approved
      </Toast>,
    );
    act(() => void vi.advanceTimersByTime(3999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps an error until it is dismissed', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast tone="error" duration={1000} onDismiss={onDismiss}>
        Sync failed
      </Toast>,
    );
    act(() => void vi.advanceTimersByTime(60000));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('pauses while hovered and resumes with the time that was left', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast duration={1000} onDismiss={onDismiss}>
        Saved
      </Toast>,
    );
    const toast = screen.getByRole('status');
    act(() => void vi.advanceTimersByTime(600));
    fireEvent.mouseEnter(toast);
    act(() => void vi.advanceTimersByTime(10000));
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.mouseLeave(toast);
    act(() => void vi.advanceTimersByTime(399));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('pauses while focus is inside', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <Toast duration={1000} actionLabel="Undo" onDismiss={onDismiss}>
        Approved
      </Toast>,
    );
    const button = screen.getByRole('button', { name: 'Undo' });
    act(() => button.focus());
    act(() => void vi.advanceTimersByTime(20000));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => button.blur());
    act(() => void vi.advanceTimersByTime(4000));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

const toast = (id: string, extra: Partial<ToastData> = {}): ToastData => ({ id, text: `Message ${id}`, ...extra });

describe('ToastStack', () => {
  it('is a labelled region holding the toasts, oldest first so the newest is nearest the edge', () => {
    render(<ToastStack label="Notifications" dismissLabel="Dismiss" onDismiss={() => undefined} toasts={[toast('a'), toast('b')]} />);
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveClass('ds-toast-stack');
    expect(Array.from(region.querySelectorAll('.ds-toast__text')).map((node) => node.textContent)).toEqual(['Message a', 'Message b']);
  });

  it('uses status for plain toasts and alert for errors inside the region', () => {
    render(<ToastStack label="Notifications" dismissLabel="Dismiss" onDismiss={() => undefined} toasts={[toast('a'), toast('b', { tone: 'error' })]} />);
    expect(screen.getByRole('status')).toHaveTextContent('Message a');
    expect(screen.getByRole('alert')).toHaveTextContent('Message b');
  });

  it('shows at most three at once: the newest three', () => {
    render(
      <ToastStack label="Notifications" dismissLabel="Dismiss" onDismiss={() => undefined} toasts={[toast('a'), toast('b'), toast('c'), toast('d')]} />,
    );
    expect(screen.queryByText('Message a')).not.toBeInTheDocument();
    expect(screen.getByText('Message b')).toBeInTheDocument();
    expect(screen.getByText('Message d')).toBeInTheDocument();
  });

  it('keeps a removed toast for its exit, then drops it', () => {
    vi.useFakeTimers();
    const props = { label: 'Notifications', dismissLabel: 'Dismiss', onDismiss: () => undefined };
    const { rerender } = render(<ToastStack {...props} toasts={[toast('a'), toast('b')]} />);
    rerender(<ToastStack {...props} toasts={[toast('b')]} />);
    expect(screen.getByText('Message a').closest('.ds-toast-stack__slot')).toHaveClass('is-leaving');
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByText('Message a')).not.toBeInTheDocument();
    expect(screen.getByText('Message b')).toBeInTheDocument();
  });

  it('calls onDismiss with the id: the dismiss button on an error, the action, and the timer', async () => {
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(
      <ToastStack
        label="Notifications"
        dismissLabel="Dismiss"
        onDismiss={onDismiss}
        toasts={[toast('e', { tone: 'error' }), toast('u', { tone: 'success', actionLabel: 'Undo', onAction })]}
      />,
    );
    expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenLastCalledWith('e');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onAction).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenLastCalledWith('u');
  });

  it('times a toast out through the stack', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(<ToastStack label="Notifications" dismissLabel="Dismiss" onDismiss={onDismiss} toasts={[toast('a', { duration: 2000 })]} />);
    act(() => void vi.advanceTimersByTime(2000));
    expect(onDismiss).toHaveBeenCalledWith('a');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <ToastStack
        label="Notifications"
        dismissLabel="Dismiss"
        onDismiss={() => undefined}
        toasts={[toast('a', { tone: 'success', actionLabel: 'Undo' }), toast('b', { tone: 'error', actionLabel: 'Try again' })]}
      />,
    );
    await expectNoA11yViolations(container);
  });
});

describe('Toast open hook', () => {
  it('has no open button when onOpen is not set', () => {
    render(<Toast dismissLabel="Dismiss">Saved</Toast>);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(document.querySelector('.ds-toast--openable')).not.toBeInTheDocument();
  });

  it('opens on click, Enter and Space', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <Toast onOpen={onOpen} openLabel="Open the chat">
        Nora replied
      </Toast>,
    );
    const open = screen.getByRole('button', { name: 'Open the chat' });
    await user.click(open);
    open.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  it('the dismiss and action buttons do not open, and are not nested in the open button', async () => {
    const onOpen = vi.fn();
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(
      <Toast onOpen={onOpen} openLabel="Open the chat" dismissLabel="Dismiss" onDismiss={onDismiss} actionLabel="Undo" onAction={onAction}>
        Nora replied
      </Toast>,
    );
    const open = screen.getByRole('button', { name: 'Open the chat' });
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onDismiss).toHaveBeenCalled();
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(open.querySelector('button')).toBeNull();
  });

  it('ToastStack forwards a per-toast onOpen', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<ToastStack label="Notifications" dismissLabel="Dismiss" onDismiss={() => {}} toasts={[{ id: 'a', text: 'Nora replied', onOpen, openLabel: 'Open the chat' }]} />);
    await user.click(screen.getByRole('button', { name: 'Open the chat' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('Toast icon action', () => {
  it('draws the action as an icon button named by its label and calls it', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onDismiss = vi.fn();
    render(
      <Toast actionLabel="Open the chat" actionIcon="external-link" onAction={onAction} onDismiss={onDismiss}>
        Nora replied
      </Toast>,
    );
    await user.click(screen.getByRole('button', { name: 'Open the chat' }));
    expect(onAction).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
  });
});

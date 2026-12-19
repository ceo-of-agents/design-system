import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { PermissionCard } from './PermissionCard';

const base = {
  title: 'Permission needed',
  summary: 'Run npm test',
  rule: { label: 'Rule to save', value: 'Bash(npm test:*)' },
  allowLabel: 'Allow',
  alwaysAllowLabel: 'Always allow',
  denyLabel: 'Deny',
  changeLabel: 'Change how this org asks for permission',
};

describe('PermissionCard', () => {
  it('fills only Allow and saves the edited rule with Always allow', async () => {
    const onAlways = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} onAlwaysAllow={onAlways} />);
    expect(screen.getByRole('heading', { name: 'Permission needed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Allow' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('button', { name: 'Deny' })).toHaveClass('ds-button--quiet');
    const input = screen.getByLabelText('Rule to save');
    expect(input).toHaveValue('Bash(npm test:*)');
    await user.clear(input);
    await user.type(input, 'Bash(npm run:*)');
    await user.click(screen.getByRole('button', { name: 'Always allow' }));
    expect(onAlways).toHaveBeenCalledWith('Bash(npm run:*)');
  });

  it('moves focus to Allow only when asked, and leaves out the rule and link when absent', () => {
    const { rerender } = render(<PermissionCard {...base} />);
    expect(screen.getByRole('button', { name: 'Allow' })).not.toHaveFocus();
    rerender(<PermissionCard {...base} rule={undefined} changeLabel={undefined} autoFocus />);
    expect(screen.getByRole('button', { name: 'Allow' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Always allow' })).toBeNull();
    expect(screen.queryByText('Change how this org asks for permission')).toBeNull();
  });

  it('collapses to a system line once resolved', () => {
    render(<PermissionCard {...base} resolvedLabel="Permission: Bash(npm test:*)" />);
    expect(screen.getByText('Permission: Bash(npm test:*)')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the unreadable variant offers to ask in the chat', async () => {
    const onAsk = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} unreadable={{ message: 'Could not show it.', askLabel: 'Ask in the chat instead', onAsk }} />);
    await user.click(screen.getByRole('button', { name: 'Ask in the chat instead' }));
    expect(onAsk).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<PermissionCard {...base} />);
    await expectNoA11yViolations(container);
  });
});

describe('PermissionCard leaving', () => {
  it('fades out, is inert and hidden from assistive technology', () => {
    const { container } = render(
      <PermissionCard title="Permission needed" summary="Run npm test" allowLabel="Allow" denyLabel="Deny" leaving />,
    );
    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveClass('is-leaving');
    expect(card).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('PermissionCard exit with onLeft', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fades, folds, then calls onLeft after fast plus fold', () => {
    vi.useFakeTimers();
    const onLeft = vi.fn();
    const { container, rerender } = render(<PermissionCard {...base} onLeft={onLeft} />);
    expect(container.querySelector('.ds-permission-slot')).toBeInTheDocument();
    rerender(<PermissionCard {...base} onLeft={onLeft} leaving />);
    const slot = container.querySelector('.ds-permission-slot') as HTMLElement;
    expect(slot).not.toHaveClass('is-folding');
    expect(container.querySelector('.ds-permission-card')).toHaveClass('is-leaving');
    act(() => void vi.advanceTimersByTime(140));
    expect(slot).toHaveClass('is-folding', 'is-removing');
    expect(onLeft).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(260));
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('folds to the resolved line, which mounts at the start of the fold', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<PermissionCard {...base} onLeft={() => {}} />);
    rerender(<PermissionCard {...base} onLeft={() => {}} leaving resolvedLabel="Permission: x" />);
    expect(screen.queryByText('Permission: x')).not.toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(140));
    expect(screen.getByText('Permission: x')).toBeInTheDocument();
    expect(container.querySelector('.ds-permission-slot')).toHaveClass('is-resolving');
  });

  it('takes one frame under reduced motion', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })));
    const onLeft = vi.fn();
    const { rerender } = render(<PermissionCard {...base} onLeft={onLeft} />);
    rerender(<PermissionCard {...base} onLeft={onLeft} leaving />);
    act(() => void vi.advanceTimersByTime(20));
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('keeps the plain fade when onLeft is not passed', () => {
    const { container } = render(<PermissionCard {...base} leaving />);
    expect(container.querySelector('.ds-permission-slot')).not.toBeInTheDocument();
  });

  it('moves focus to the next pending card Allow before the card goes inert', () => {
    const { rerender } = render(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} title="First" onLeft={() => {}} />
        <PermissionCard {...base} title="Second" onLeft={() => {}} />
      </div>,
    );
    const first = screen.getByRole('heading', { name: 'First' }).closest('.ds-permission-card') as HTMLElement;
    (first.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} title="First" onLeft={() => {}} leaving />
        <PermissionCard {...base} title="Second" onLeft={() => {}} />
      </div>,
    );
    const second = screen.getByRole('heading', { name: 'Second' }).closest('.ds-permission-card') as HTMLElement;
    expect(document.activeElement).toBe(second.querySelector('[data-permission-allow]'));
  });

  it('moves focus to returnFocusRef, else to the log', () => {
    const target = document.createElement('button');
    document.body.appendChild(target);
    const ref = { current: target };
    const { rerender } = render(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} returnFocusRef={ref} />
      </div>,
    );
    (document.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} returnFocusRef={ref} leaving />
      </div>,
    );
    expect(document.activeElement).toBe(target);
    target.remove();
  });

  it('moves focus to the log when nothing else is given', () => {
    const { rerender } = render(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} />
      </div>,
    );
    (document.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} leaving />
      </div>,
    );
    expect(document.activeElement).toBe(screen.getByRole('log'));
  });
});

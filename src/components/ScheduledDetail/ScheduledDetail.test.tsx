import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import * as stories from './ScheduledDetail.stories';
import { ScheduledDetail } from './ScheduledDetail';

const base = { backLabel: 'All scheduled tasks', name: 'Decisions', owner: { name: 'Nora' }, ownerLine: 'In charge: Nora', frequency: 'Every weekday' };

describe('ScheduledDetail', () => {
  it.each(Object.entries(composeStories(stories)))('story %s has no axe violations', async (_name, Story) => {
    const { container } = render(<Story />);
    await expectNoA11yViolations(container);
  });

  it('is named by its heading, with headings in order and no filled button', () => {
    const { Full } = composeStories(stories);
    const { container } = render(<Full />);
    expect(screen.getByRole('region', { name: 'Decisions from the channel' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Decisions from the channel' })).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Runs', 'What it does']);
    expect(container.querySelector('.ds-button--primary')).toBeNull();
  });

  it('runs the back, action, menu and earlier handlers by keyboard; a busy action fires nothing', async () => {
    const calls = { back: vi.fn(), pause: vi.fn(), edit: vi.fn(), open: vi.fn(), earlier: vi.fn() };
    const ref = createRef<HTMLElement>();
    render(
      <ScheduledDetail
        {...base}
        ref={ref}
        className="extra"
        onBack={calls.back}
        actions={[{ id: 'p', label: 'Pause', busy: true, busyLabel: 'Pausing', onClick: calls.pause }, { id: 'e', label: 'Edit', onClick: calls.edit }]}
        more={{ label: 'More actions', items: [{ id: 'open', label: 'Open on Claude', onSelect: calls.open }] }}
        runs={{ title: 'Runs', note: 'Some runs may be missing.', emptyLabel: 'No run found yet.', earlier: { label: 'Show earlier runs', onClick: calls.earlier } }}
      />,
    );
    expect(ref.current).toHaveClass('ds-scheduled-detail', 'extra');
    expect(screen.getByText('Some runs may be missing.')).toBeVisible();
    expect(screen.getByText('No run found yet.')).toBeVisible();
    expect(screen.queryByRole('list')).toBeNull();
    for (const name of ['All scheduled tasks', 'Pausing', 'Edit', 'Show earlier runs']) {
      screen.getByRole('button', { name }).focus();
      await userEvent.keyboard('{Enter}');
    }
    expect(calls.back).toHaveBeenCalledOnce();
    expect(calls.pause).not.toHaveBeenCalled();
    expect(calls.edit).toHaveBeenCalledOnce();
    expect(calls.earlier).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Open on Claude' }));
    expect(calls.open).toHaveBeenCalledOnce();
  });

  it('moves focus to the heading only when asked', () => {
    const { unmount } = render(<ScheduledDetail {...base} />);
    expect(screen.getByRole('heading', { name: 'Decisions' })).not.toHaveFocus();
    unmount();
    render(<ScheduledDetail {...base} focusHeading />);
    expect(screen.getByRole('heading', { name: 'Decisions' })).toHaveFocus();
  });

  it('draws the next run only when given', () => {
    const { rerender } = render(<ScheduledDetail {...base} nextRun="Next: tomorrow" />);
    expect(screen.getByText('Next: tomorrow')).toBeVisible();
    rerender(<ScheduledDetail {...base} />);
    expect(screen.queryByText('Next: tomorrow')).toBeNull();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import * as stories from './ScheduledDetail.stories';
import { ScheduledDetail } from './ScheduledDetail';
import { readSrc, rule } from '../../../test/css-helpers';

const base = { name: 'Decisions', owner: { name: 'Nora' }, ownerLine: 'In charge: Nora', frequency: 'Every weekday' };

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

  it('runs the action, menu and earlier handlers by keyboard; a busy action fires nothing', async () => {
    const calls = { pause: vi.fn(), edit: vi.fn(), open: vi.fn(), earlier: vi.fn() };
    const ref = createRef<HTMLElement>();
    render(
      <ScheduledDetail
        {...base}
        ref={ref}
        className="extra"
        actions={[{ id: 'p', label: 'Pause', busy: true, busyLabel: 'Pausing', onClick: calls.pause }, { id: 'e', label: 'Edit', onClick: calls.edit }]}
        more={{ label: 'More actions', items: [{ id: 'open', label: 'Open on Claude', onSelect: calls.open }] }}
        runs={{ title: 'Runs', note: 'Some runs may be missing.', emptyLabel: 'No run found yet.', earlier: { label: 'Show earlier runs', onClick: calls.earlier } }}
      />,
    );
    expect(ref.current).toHaveClass('ds-scheduled-detail', 'extra');
    expect(screen.getByText('Some runs may be missing.')).toBeVisible();
    expect(screen.getByText('No run found yet.')).toBeVisible();
    expect(screen.queryByRole('list')).toBeNull();
    for (const name of ['Pausing', 'Edit', 'Show earlier runs']) {
      screen.getByRole('button', { name }).focus();
      await userEvent.keyboard('{Enter}');
    }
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

  it('draws no back button', () => {
    render(<ScheduledDetail {...base} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps the menu last in the button row when there are actions', () => {
    const { Full } = composeStories(stories);
    const { container } = render(<Full />);
    const row = container.querySelector('.ds-scheduled-detail__actions')!;
    expect(row.lastElementChild).toContainElement(screen.getByRole('button', { name: 'More actions' }));
    expect(container.querySelector('.ds-scheduled-detail__more')).toBeNull();
  });

  it('puts the menu at the end of the head, after the name, when there are no actions', async () => {
    const { NoActions } = composeStories(stories);
    const { container } = render(<NoActions />);
    expect(container.querySelector('.ds-scheduled-detail__actions')).toBeNull();
    const head = container.querySelector('.ds-scheduled-detail__head')!;
    const menu = screen.getByRole('button', { name: 'More actions' });
    expect(head).toHaveClass('has-more');
    expect(head.lastElementChild).toContainElement(menu);
    screen.getByRole('heading', { level: 2 }).focus();
    await userEvent.tab();
    expect(menu).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  it('centres that menu on one title line with tokens', () => {
    const box = rule(readSrc('components/ScheduledDetail/ScheduledDetail.css'), '.ds-scheduled-detail__more');
    expect(box).toContain('height: 1lh');
    expect(box).toContain('font: var(--font-title)');
    expect(box).toContain('align-items: center');
  });

  it('draws the next run only when given', () => {
    const { rerender } = render(<ScheduledDetail {...base} nextRun="Next: tomorrow" />);
    expect(screen.getByText('Next: tomorrow')).toBeVisible();
    rerender(<ScheduledDetail {...base} />);
    expect(screen.queryByText('Next: tomorrow')).toBeNull();
  });
});

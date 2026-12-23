import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { hint, quoteRun, reportRun, sampleRuns } from '../_internal/scheduled-story-data';
import * as stories from './RunRow.stories';
import { RunRow } from './RunRow';

const base = { when: 'Today, 08:30', status: { tone: 'fine', label: 'Done' }, externalHint: hint } as const;
const inList = (node: React.ReactNode) => <ul>{node}</ul>;

describe('RunRow', () => {
  it.each(Object.entries(composeStories(stories)))('story %s has no axe violations', async (_name, Story) => {
    const { container } = render(<Story />);
    await expectNoA11yViolations(container);
  });

  it('every sample form is axe clean open', async () => {
    const { container } = render(inList(sampleRuns.map(({ key, ...props }) => <RunRow key={key} {...props} defaultOpen />)));
    await expectNoA11yViolations(container);
  });

  it('opens and closes by keyboard, with aria-expanded and aria-controls', async () => {
    const onOpenChange = vi.fn();
    const ref = createRef<HTMLLIElement>();
    render(inList(<RunRow ref={ref} className="extra" {...base} run={reportRun} onOpenChange={onOpenChange} />));
    expect(ref.current?.tagName).toBe('LI');
    expect(ref.current).toHaveClass('ds-run', 'extra');
    const toggle = screen.getByRole('button', { name: /Today, 08:30 Done 4 lines/ });
    const region = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(region).toHaveAttribute('inert');
    expect(toggle.querySelector('a, button')).toBeNull();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(region).not.toHaveAttribute('inert');
    await userEvent.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('can be controlled', async () => {
    const onOpenChange = vi.fn();
    render(inList(<RunRow {...base} run={reportRun} open={false} onOpenChange={onOpenChange} />));
    const toggle = screen.getByRole('button', { name: /Today/ });
    await userEvent.click(toggle);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('draws the report: sections with items or an empty word, links with the hint, the recorded line', () => {
    render(inList(<RunRow {...base} run={reportRun} defaultOpen />));
    expect(screen.getByRole('group', { name: 'Today, 08:30 What the run reported' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'What the run reported' })).toBeInTheDocument();
    expect(screen.queryByText('Left alone')).toBeNull();
    expect(screen.getByText('Unsure about').nextElementSibling).toHaveTextContent('Nothing');
    const link = screen.getByRole('link', { name: 'Open the page (opens in the browser)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /Added: the free trial/ })).toHaveAttribute('href', 'https://example.com/page#a');
    expect(screen.getByRole('button', { name: 'Open the note' })).toBeInTheDocument();
  });

  it('keeps a quoted message as literal text', () => {
    const { container } = render(inList(<RunRow {...base} run={quoteRun} defaultOpen />));
    expect(container.querySelector('.ds-run__summary')).toBeNull();
    const quote = container.querySelector('blockquote')!;
    expect(quote.textContent).toBe('Done for today.\n<b>not bold</b> [not a link](https://example.com)');
    expect(quote.querySelector('b, a')).toBeNull();
  });

  it.each([
    ['no report', undefined],
    ['unreadable', 'We could not read the report of this run.'],
    ['not confirmed', 'We cannot confirm it ran at 08:30.'],
  ])('%s does not open and keeps its link', (_name, note) => {
    render(inList(<RunRow {...base} run={{ kind: 'closed', note, link: { label: 'Open the full run', href: 'https://example.com/r' } }} />));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('link', { name: /Open the full run/ })).toBeVisible();
    if (note) expect(screen.getByText(note)).toBeVisible();
  });
});

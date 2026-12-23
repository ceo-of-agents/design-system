import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { Banner } from '../Banner/Banner';
import { planArgs } from '../_internal/scheduled-story-data';
import * as stories from './SchedulePlanCard.stories';
import { SchedulePlanCard } from './SchedulePlanCard';

const forms = Object.entries(composeStories(stories));

describe('SchedulePlanCard', () => {
  it.each(forms)('story %s has no axe violations', async (_name, Story) => {
    const { container } = render(<Story />);
    for (const value of container.querySelectorAll('.ds-fact-list__row > dd')) expect(value).not.toBeEmptyDOMElement();
    await expectNoA11yViolations(container);
  });

  it('is a group named by its title, with headings in order', () => {
    const ref = createRef<HTMLElement>();
    render(<SchedulePlanCard {...planArgs} ref={ref} className="extra" data-testid="card" />);
    const card = screen.getByRole('group', { name: 'Customer questions' });
    expect(card).toBe(screen.getByTestId('card'));
    expect(ref.current).toBe(card);
    expect(card).toHaveClass('ds-schedule-plan', 'extra');
    expect(screen.getByRole('heading', { level: 3, name: 'Customer questions' })).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Set on Claude', 'What it is asked to do']);
  });

  it('fires each button by keyboard, and fills the primary only while last', async () => {
    const calls = { create: vi.fn(), trial: vi.fn(), change: vi.fn(), dismiss: vi.fn() };
    const props = {
      ...planArgs,
      instructions: undefined,
      groups: [],
      primary: { label: 'Create task', onClick: calls.create },
      secondary: { label: 'Try it first', onClick: calls.trial },
      change: { label: 'Change something', onClick: calls.change },
      dismiss: { label: 'Not now', onClick: calls.dismiss },
    };
    const { rerender } = render(<SchedulePlanCard {...props} />);
    expect(screen.getByRole('button', { name: 'Create task' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('button', { name: 'Try it first' })).toHaveClass('ds-button--quiet');
    expect(screen.getByRole('button', { name: 'Not now' })).toHaveClass('ds-button--ghost');
    for (const fn of Object.values(calls)) {
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      expect(fn).toHaveBeenCalledOnce();
    }
    rerender(<SchedulePlanCard {...props} last={false} />);
    expect(screen.getByRole('button', { name: 'Create task' })).toHaveClass('ds-button--quiet');
  });

  it('a blocked primary stays focusable, is described by the visible reason and never calls the handler', async () => {
    const create = vi.fn();
    const choose = vi.fn();
    render(<SchedulePlanCard {...planArgs} primary={{ label: 'Create task', onClick: create, blockedReason: 'Not chosen yet.', reasonAction: { label: 'Choose', onClick: choose } }} />);
    const button = screen.getByRole('button', { name: 'Create task' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleDescription('Not chosen yet.');
    button.focus();
    expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(button);
    expect(create).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Choose' }));
    expect(choose).toHaveBeenCalledOnce();
  });

  it('pressing a blocked button, by click or Enter, says the reason and never calls the action', async () => {
    const create = vi.fn();
    render(<SchedulePlanCard {...planArgs} primary={{ label: 'Create task', onClick: create, blockedReason: 'Not chosen yet.' }} />);
    const button = screen.getByRole('button', { name: 'Create task' });
    const live = button.parentElement?.querySelector('[role="status"]');
    expect(live?.textContent).toBe('');
    await userEvent.click(button);
    expect(live?.textContent).toBe('Not chosen yet.');
    await userEvent.keyboard('{Enter}');
    // Said again: the text changes by one no-break space.
    expect(live?.textContent).toBe('Not chosen yet.\u00a0');
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps the button node and its focus when the reason goes away', () => {
    const { rerender } = render(<SchedulePlanCard {...planArgs} primary={{ label: 'Create task', blockedReason: 'Wait.' }} />);
    const button = screen.getByRole('button', { name: 'Create task' });
    button.focus();
    rerender(<SchedulePlanCard {...planArgs} primary={{ label: 'Create task' }} />);
    expect(screen.getByRole('button', { name: 'Create task' })).toBe(button);
    expect(button).toHaveFocus();
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  it('the compulsory trial: the blocked action comes last, quiet, with its reason, and fires nothing', async () => {
    const trial = vi.fn();
    render(
      <SchedulePlanCard {...planArgs} instructions={undefined} primary={{ label: 'Try it first', onClick: trial }} secondary={undefined} blocked={{ label: 'Create task', reason: 'Try it first, others use this page.' }} />,
    );
    const blocked = screen.getByRole('button', { name: 'Create task' });
    expect(blocked).toHaveClass('ds-button--quiet');
    expect(blocked).toHaveAttribute('aria-disabled', 'true');
    expect(blocked).toHaveAccessibleDescription('Try it first, others use this page.');
    expect(screen.getAllByRole('button').filter((b) => b.classList.contains('ds-button')).at(-1)).toBe(blocked);
    await userEvent.click(blocked);
    expect(trial).not.toHaveBeenCalled();
  });

  it('with no action it draws no buttons row: only the banner button and the instructions disclosure', async () => {
    const { container } = render(
      <SchedulePlanCard
        {...planArgs}
        groups={[]}
        primary={undefined}
        secondary={undefined}
        change={undefined}
        dismiss={undefined}
        banner={<Banner actionLabel="Check on Claude">We could not confirm that the task was created.</Banner>}
      />,
    );
    // The disclosure is a `summary`, not a button role.
    expect([...container.querySelectorAll('button, summary')].map((b) => b.textContent)).toEqual(['Read the full instructions', 'Check on Claude']);
    expect(container.querySelector('.ds-schedule-plan__buttons')).toBeNull();
    await expectNoA11yViolations(container);
  });

  it('while busy no button fires', async () => {
    const fn = vi.fn();
    render(
      <SchedulePlanCard
        {...planArgs}
        instructions={undefined}
        groups={[]}
        primary={{ label: 'Create task', busy: true, busyLabel: 'Creating', onClick: fn }}
        secondary={{ label: 'Try it first', onClick: fn }}
        change={{ label: 'Change something', onClick: fn }}
        dismiss={{ label: 'Not now', onClick: fn }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Creating' })).toHaveAttribute('aria-busy', 'true');
    for (const button of screen.getAllByRole('button')) await userEvent.click(button);
    expect(fn).not.toHaveBeenCalled();
  });

  it('autoFocus goes to the card, never to a button, and then nothing is announced', () => {
    render(<SchedulePlanCard {...planArgs} autoFocus announcement="Summary ready: Customer questions" />);
    expect(screen.getByRole('group', { name: 'Customer questions' })).toHaveFocus();
    expect(screen.queryByText('Summary ready: Customer questions')).toBeNull();
  });

  it('announces through a status that is mounted empty and then filled', async () => {
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      seen.push([...document.querySelectorAll('[role="status"].ds-visually-hidden')].map((n) => n.textContent).join(''));
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    await act(async () => {
      render(<SchedulePlanCard {...planArgs} announcement="Summary ready: Customer questions" />);
    });
    observer.disconnect();
    expect(seen[0]).toBe('');
    expect(seen.at(-1)).toBe('Summary ready: Customer questions');
    expect(screen.getByRole('group', { name: 'Customer questions' })).not.toHaveFocus();
  });

  it('keeps the instructions as literal text', () => {
    const { container } = render(<SchedulePlanCard {...planArgs} instructions={{ label: 'Read', text: '**bold** <b>x</b>' }} />);
    const pre = container.querySelector('pre');
    expect(pre?.textContent).toBe('**bold** <b>x</b>');
    expect(pre?.querySelector('*')).toBeNull();
  });

  it('the added form picks the owner from a labelled select', async () => {
    const onChange = vi.fn();
    render(<SchedulePlanCard {...planArgs} owner={{ label: 'In charge', name: 'Sam', select: { value: 'sam', onChange, options: [{ value: 'sam', label: 'Sam' }, { value: 'nora', label: 'Nora' }] } }} />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'In charge' }), 'nora');
    expect(onChange).toHaveBeenCalledWith('nora');
  });
});

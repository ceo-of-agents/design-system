import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState } from './EmptyState';
import { expectNoA11yViolations } from '../_internal/axe';

describe('EmptyState', () => {
  it('panel: a title only, not a live region on first paint', () => {
    const { container } = render(<EmptyState title="No departments yet." />);
    expect(screen.getByText('No departments yet.')).toHaveClass('ds-empty__title');
    expect(container.firstElementChild).not.toHaveAttribute('role');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('.ds-empty__icon')).toBeNull();
  });

  it('icon: a neutral check on a soft disc, announced politely when it opts in', () => {
    const { container } = render(<EmptyState variant="icon" title="Nothing waiting on you" announce />);
    expect(container.querySelector('.ds-empty__icon svg')).not.toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Nothing waiting on you');
    expect(container.firstElementChild).toHaveClass('ds-empty--icon');
  });

  it('full: title, body and one quiet button that calls back', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(<EmptyState variant="full" title="No org chart yet" body="Add a department to start." actionLabel="Add department" onAction={onAction} />);
    expect(screen.getByText('Add a department to start.')).toHaveClass('ds-empty__body');
    const button = screen.getByRole('button', { name: 'Add department' });
    expect(button).toHaveClass('ds-button--quiet');
    await user.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('full: the button can be primary when the view has no other primary', () => {
    render(<EmptyState variant="full" title="Empty" actionLabel="Start" actionVariant="primary" />);
    expect(screen.getByRole('button', { name: 'Start' })).toHaveClass('ds-button--primary');
  });

  it('error: a danger alert icon and a quiet button', () => {
    const { container } = render(<EmptyState variant="error" title="Could not read the file." actionLabel="Ask the assistant to fix it" />);
    expect(container.firstElementChild).toHaveClass('ds-empty--error');
    expect(container.querySelector('.ds-empty__icon svg')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Ask the assistant to fix it' })).toHaveClass('ds-button--quiet');
  });

  it('thread start: a heading and at most three quiet suggestion buttons', async () => {
    const onSuggest = vi.fn();
    const user = userEvent.setup();
    render(
      <EmptyState
        variant="thread"
        title="Start with a question for Sam"
        suggestionsLabel="Suggestions"
        suggestions={['What is blocked?', 'Summarise today', 'Plan next week', 'A fourth one']}
        onSuggest={onSuggest}
      />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Start with a question for Sam' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Suggestions' });
    const buttons = group.querySelectorAll('button');
    expect(buttons).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Summarise today' }));
    expect(onSuggest).toHaveBeenCalledWith('Summarise today');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <EmptyState title="No departments yet." />
        <EmptyState variant="icon" title="Nothing waiting on you" />
        <EmptyState variant="full" title="No org chart yet" body="Add a department." actionLabel="Add department" />
        <EmptyState variant="error" title="Could not read the file." actionLabel="Ask the assistant to fix it" />
        <EmptyState variant="thread" title="Start with a question" suggestionsLabel="Suggestions" suggestions={['One', 'Two', 'Three']} />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

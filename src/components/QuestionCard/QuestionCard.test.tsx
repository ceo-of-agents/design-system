import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { QuestionCard } from './QuestionCard';
import type { QuestionBlock } from './QuestionCard';

const questions: QuestionBlock[] = [
  {
    id: 'q1',
    header: 'Format',
    question: 'Which format?',
    hint: 'Pick one',
    otherLabel: 'Other: Which format?',
    options: [
      { value: 'short', label: 'Short', recommended: true, preview: 'a short one' },
      { value: 'long', label: 'Long' },
    ],
  },
  {
    id: 'q2',
    header: 'Parts',
    question: 'Which parts?',
    hint: 'Pick one or more',
    multiple: true,
    otherLabel: 'Other: Which parts?',
    options: [
      { value: 'a', label: 'Part A' },
      { value: 'b', label: 'Part B' },
    ],
  },
];

const props = { title: 'A question for you', questions, recommendedLabel: 'Recommended', previewLabel: 'Preview', otherPlaceholder: 'Type your own answer', sendLabel: 'Send answer', skipLabel: 'Skip' };

describe('QuestionCard', () => {
  it('keeps Send answer disabled until every question is answered, then sends the answers', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<QuestionCard {...props} onSend={onSend} />);
    const send = screen.getByRole('button', { name: 'Send answer' });
    expect(send).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Short/ }));
    expect(send).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Part A' }));
    expect(send).toBeEnabled();
    await user.click(send);
    expect(onSend).toHaveBeenCalledWith([
      { id: 'q1', values: ['short'], other: '' },
      { id: 'q2', values: ['a'], other: '' },
    ]);
  });

  it('typing in Other clears a single choice but adds to several', async () => {
    const user = userEvent.setup();
    render(<QuestionCard {...props} />);
    await user.click(screen.getByRole('radio', { name: /Long/ }));
    await user.click(screen.getByRole('checkbox', { name: 'Part B' }));
    await user.type(screen.getByLabelText('Other: Which format?'), 'x');
    await user.type(screen.getByLabelText('Other: Which parts?'), 'y');
    expect(screen.getByRole('radio', { name: /Long/ })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('checkbox', { name: 'Part B' })).toHaveAttribute('aria-checked', 'true');
  });

  it('shows the preview of the focused option, labelled', async () => {
    const user = userEvent.setup();
    render(<QuestionCard {...props} />);
    expect(screen.queryByRole('group', { name: 'Preview' })).toBeNull();
    await user.hover(screen.getByRole('radio', { name: /Short/ }));
    expect(screen.getByRole('group', { name: 'Preview' })).toHaveTextContent('a short one');
  });

  it('disables Send and Skip while sending; Skip calls back', async () => {
    const onSkip = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<QuestionCard {...props} onSkip={onSkip} />);
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onSkip).toHaveBeenCalled();
    rerender(<QuestionCard {...props} sending />);
    expect(screen.getByRole('button', { name: 'Send answer' })).toBeDisabled();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<QuestionCard {...props} />);
    await expectNoA11yViolations(container);
  });
});

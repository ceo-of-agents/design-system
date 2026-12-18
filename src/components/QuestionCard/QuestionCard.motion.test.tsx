import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs } from '../_internal/motion';
import { QuestionCard } from './QuestionCard';
import type { QuestionCardProps } from './QuestionCard';

const props: QuestionCardProps = {
  title: 'A question for you',
  questions: [{ id: 'q1', header: 'Date', question: 'When?', hint: 'Pick one', otherLabel: 'Other: When?', options: [{ value: 'a', label: 'Friday' }] }],
  recommendedLabel: 'Recommended',
  previewLabel: 'Preview',
  otherPlaceholder: 'Type your own answer',
  sendLabel: 'Send answer',
  skipLabel: 'Skip',
};

describe('QuestionCard motion (10.5)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('sending: Send keeps its label and is disabled; a Spinner appears beside it', () => {
    render(<QuestionCard {...props} sending sendingLabel="Sending" />);
    expect(screen.getByRole('button', { name: 'Send answer' })).toBeDisabled();
    expect(document.querySelector('.ds-question-card__spinner')).toBeInTheDocument();
  });

  it('a refused answer re-enables Send by colour and shows the error text, no spinner', () => {
    render(<QuestionCard {...props} error="The answer was not accepted." />);
    expect(screen.getByRole('alert')).toHaveTextContent('The answer was not accepted.');
    expect(document.querySelector('.ds-question-card__spinner')).not.toBeInTheDocument();
  });

  it('resolved: the card fades out and the slot closes, then onLeft (fast + fold)', () => {
    vi.useFakeTimers();
    const onLeft = vi.fn();
    const { container } = render(<QuestionCard {...props} leaving onLeft={onLeft} />);
    expect(container.querySelector('.ds-question-slot')).toHaveClass('is-leaving');
    act(() => {
      vi.advanceTimersByTime(durationMs('fast') + durationMs('fold'));
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PickedUpRow, TopicLink } from './TopicLink';
import type { TopicLinkProps } from './TopicLink';
import { ChapterCard } from '../Timeline/Timeline';
import { expectNoA11yViolations } from '../_internal/axe';

const props: TopicLinkProps = {
  title: 'Login fix',
  onClick: () => {},
  tooltip: 'Go to chat',
  onDetails: () => {},
  detailsLabel: 'Read the details: Login fix',
  detailsTooltip: 'Read the details',
};

describe('TopicLink', () => {
  it('is a link then a button, inline elements only, and Enter follows the link', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onDetails = vi.fn();
    const { container } = render(
      <p>
        See <TopicLink {...props} onClick={onClick} onDetails={onDetails} />.
      </p>,
    );
    await user.tab();
    expect(screen.getByRole('link', { name: 'Login fix' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Read the details: Login fix' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onDetails).toHaveBeenCalledTimes(1);
    expect(container.querySelector('p div, p p, p ul, button button, [role="link"] button')).toBeNull();
    await expectNoA11yViolations(container);
  });

  it('unavailable: aria-disabled and described, announces and calls nothing; details works', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onDetails = vi.fn();
    const { container } = render(<TopicLink {...props} onClick={onClick} onDetails={onDetails} unavailableReason="Not in this chat" />);
    const link = screen.getByRole('link', { name: 'Login fix' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAccessibleDescription('Not in this chat');
    await user.click(link);
    expect(screen.getByRole('status').textContent).toBe('Not in this chat');
    expect(onClick).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button'));
    expect(onDetails).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });
});

describe('PickedUpRow', () => {
  it('goes to the earlier topic, or is disabled with the reason beside it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<PickedUpRow label="Picked up from: Login fix" onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: 'Picked up from: Login fix' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<PickedUpRow label="Picked up from: Login fix" onClick={onClick} unavailableReason="Not in this chat" />);
    const row = screen.getByRole('button');
    expect(row).toHaveAttribute('aria-disabled', 'true');
    expect(row).toHaveAccessibleDescription('Not in this chat');
    await user.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('Not in this chat');
  });
});

describe('ChapterCard go to chat', () => {
  const card = { open: true, inline: true, onClose: () => {}, title: 'Login fix', closeLabel: 'Close', meta: ['Opened 3 Dec'], summary: 'Ada merged the fix.', resumeLabel: 'Resume', showLabel: 'Go to chat' };

  it('calls onShow; with a reason it is aria-disabled, shows it beside and calls nothing', async () => {
    const user = userEvent.setup();
    const onShow = vi.fn();
    const { container, rerender } = render(<ChapterCard {...card} onShow={onShow} />);
    await user.click(screen.getByRole('button', { name: 'Go to chat' }));
    expect(onShow).toHaveBeenCalledTimes(1);
    rerender(<ChapterCard {...card} onShow={onShow} showDisabledReason="Not in this chat" pickedUp={{ label: 'Picked up from: Pricing page', onClick: () => {} }} />);
    const go = screen.getByRole('button', { name: 'Go to chat' });
    expect(go).toHaveAttribute('aria-disabled', 'true');
    expect(go).toHaveAccessibleDescription('Not in this chat');
    expect(go.previousElementSibling).toHaveTextContent('Not in this chat');
    await user.click(go);
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Picked up from: Pricing page' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

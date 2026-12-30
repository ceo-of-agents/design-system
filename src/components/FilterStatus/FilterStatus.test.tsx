import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { FilterStatus } from './FilterStatus';

describe('FilterStatus', () => {
  it('announces the text in one live region and offers the link', async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();
    const { container, rerender } = render(<FilterStatus text="" actionLabel="Show all" onAction={onAction} />);
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<FilterStatus text="6 hidden, 1 urgent." actionLabel="Show all" onAction={onAction} />);
    // The same region, with the text only: the link is not part of what is announced.
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent(/^6 hidden, 1 urgent\.$/);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
});

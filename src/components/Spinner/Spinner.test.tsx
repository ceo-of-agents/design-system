import { render, screen } from '@testing-library/react';
import { Spinner } from './Spinner';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Spinner', () => {
  it('is a status region named by its label', () => {
    render(<Spinner label="Loading messages" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading messages');
  });

  it('is decorative without a label', () => {
    const { container } = render(<Spinner />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has the size class', () => {
    const { container } = render(<Spinner size={20} />);
    expect(container.firstElementChild).toHaveClass('ds-spinner-root--20');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Spinner label="Loading" />);
    await expectNoA11yViolations(container);
  });
});

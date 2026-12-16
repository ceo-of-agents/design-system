import { render, screen } from '@testing-library/react';
import { Spinner } from './Spinner';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Spinner', () => {
  it('is an image named by its label', () => {
    render(<Spinner label="Working" />);
    expect(screen.getByRole('img', { name: 'Working' })).toBeInTheDocument();
  });

  it('is decorative without a label', () => {
    const { container } = render(<Spinner />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has the size class', () => {
    const { container } = render(<Spinner size={12} />);
    expect(container.firstElementChild).toHaveClass('ds-spinner-root--12');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Spinner label="Working" />);
    await expectNoA11yViolations(container);
  });
});

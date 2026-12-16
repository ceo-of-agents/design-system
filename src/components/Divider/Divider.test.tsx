import { render, screen } from '@testing-library/react';
import { Divider } from './Divider';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Divider', () => {
  it('is a horizontal separator by default', () => {
    render(<Divider />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('can be vertical', () => {
    render(<Divider orientation="vertical" />);
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-orientation', 'vertical');
    expect(sep).toHaveClass('ds-divider--vertical');
  });

  it('decorative has no separator role', () => {
    render(<Divider decorative />);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Divider />);
    await expectNoA11yViolations(container);
  });
});

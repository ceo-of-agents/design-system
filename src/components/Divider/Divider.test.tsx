import { render, screen } from '@testing-library/react';
import { Divider } from './Divider';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Divider', () => {
  it('is a native hr, a separator by role', () => {
    const { container } = render(<Divider />);
    expect(container.firstElementChild?.tagName).toBe('HR');
    expect(screen.getByRole('separator')).toHaveClass('ds-divider');
  });

  it('the day divider shows its label as plain text between two hidden rules', () => {
    const { container } = render(<Divider label="12 December" />);
    expect(screen.getByText('12 December')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelectorAll('.ds-divider__rule[aria-hidden="true"]')).toHaveLength(2);
    expect(container.firstElementChild).toHaveClass('ds-divider--day');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Divider />
        <Divider label="12 December" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

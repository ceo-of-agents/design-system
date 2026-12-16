import { render } from '@testing-library/react';
import { Skeleton } from './Skeleton';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Skeleton', () => {
  it('is hidden from assistive technology and static', () => {
    const { container } = render(<Skeleton variant="circle" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveClass('ds-skeleton--circle');
  });

  it('takes width and height', () => {
    const { container } = render(<Skeleton variant="block" width="50%" height="var(--size-avatar-96)" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.style.width).toBe('50%');
    expect(el.style.height).toBe('var(--size-avatar-96)');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Skeleton />);
    await expectNoA11yViolations(container);
  });
});

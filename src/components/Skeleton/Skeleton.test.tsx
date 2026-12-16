import { render, screen } from '@testing-library/react';
import { Skeleton, SkeletonGroup } from './Skeleton';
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

  it('SkeletonGroup is busy and named, its shapes hidden', () => {
    render(
      <SkeletonGroup label="Loading a waiting item">
        <Skeleton />
      </SkeletonGroup>,
    );
    const group = screen.getByRole('group', { name: 'Loading a waiting item' });
    expect(group).toHaveAttribute('aria-busy', 'true');
    expect(group.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Skeleton />);
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import { LoadingView } from './LoadingView';

describe('LoadingView', () => {
  it('is a busy status with a hidden label', () => {
    render(<LoadingView layout="thread" label="Loading…" />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent('Loading…');
    expect(region.querySelectorAll('.ds-skeleton')).toHaveLength(3);
  });

  it('draws one two-bar row per count and clears busy when the content lands', () => {
    const { container } = render(<LoadingView layout="rows" label="Loading…" count={3} busy={false} />);
    expect(container.querySelectorAll('.ds-loading__row')).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'false');
  });
});

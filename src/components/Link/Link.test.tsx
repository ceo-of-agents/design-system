import { render, screen } from '@testing-library/react';
import { Link } from './Link';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Link', () => {
  it('is a link named by its text', () => {
    render(<Link href="/guide">Read the guide</Link>);
    const link = screen.getByRole('link', { name: 'Read the guide' });
    expect(link).toHaveAttribute('href', '/guide');
    expect(link).not.toHaveAttribute('target');
  });

  it('external opens in a new tab with noopener', () => {
    render(
      <Link href="https://example.com" external>
        Read the guide
      </Link>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Link href="/guide">Read the guide</Link>);
    await expectNoA11yViolations(container);
  });
});

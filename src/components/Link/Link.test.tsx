import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { Link, LinkButton } from './Link';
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

  it('LinkButton is a native button styled as a link and fires on Enter', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<LinkButton onClick={onClick}>Show more</LinkButton>);
    const button = screen.getByRole('button', { name: 'Show more' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('ds-link');
    button.focus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

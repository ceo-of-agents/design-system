import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { Link, LinkButton } from './Link';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Link href safety', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(['https://example.com/a', 'mailto:hi@example.com', '/guide', 'guide/page', './x', '../x', '#top', '?q=1', 'HTTPS://example.com'])(
    'renders an anchor for %s',
    (href) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(<Link href={href}>Read the guide</Link>);
      expect(screen.getByRole('link', { name: 'Read the guide' })).toHaveAttribute('href', href);
      expect(console.warn).not.toHaveBeenCalled();
    },
  );

  it.each([
    'http://example.com',
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'java\nscript:alert(1)',
    'file:///etc/passwd',
    'data:text/html,<b>x</b>',
    'vbscript:x',
    'ftp://example.com',
    '//example.com/x',
  ])('renders %j as plain text with a development warning', (href) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<Link href={href}>Read the guide</Link>);
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
    expect(container.firstElementChild?.tagName).toBe('SPAN');
    expect(container).toHaveTextContent('Read the guide');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('adds noopener noreferrer to https links to another origin, not to relative ones', () => {
    const { rerender } = render(<Link href="https://example.com/a">Out</Link>);
    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link')).not.toHaveAttribute('target');
    rerender(<Link href="/a">Rel</Link>);
    expect(screen.getByRole('link')).not.toHaveAttribute('rel');
  });

  it('keeps caller rel tokens next to the guard', () => {
    render(
      <Link href="https://example.com" rel="author">
        Out
      </Link>,
    );
    expect(screen.getByRole('link').getAttribute('rel')?.split(' ').sort()).toEqual(['author', 'noopener', 'noreferrer']);
  });

  it('stays silent in production builds, still plain text', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Link href="javascript:void(0)">Read the guide</Link>);
    process.env.NODE_ENV = previous;
    expect(warn).not.toHaveBeenCalled();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('renders when `process` does not exist (browser or Electron renderer bundle)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('process', undefined);
    try {
      expect(typeof process).toBe('undefined');
      render(<Link href="/guide">Guide</Link>);
      render(<Link href="javascript:void(1)">Unsafe</Link>);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(screen.getByRole('link', { name: 'Guide' })).toBeInTheDocument();
    expect(screen.getByText('Unsafe').tagName).toBe('SPAN');
    expect(warn).not.toHaveBeenCalled();
  });
});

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
    expect(link.getAttribute('rel')).toContain('noreferrer');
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

describe('LinkButton reference variant', () => {
  it('is a link-styled button that shows the title', async () => {
    const onClick = vi.fn();
    render(<LinkButton variant="reference" onClick={onClick}>Reply to Ivo</LinkButton>);
    const button = screen.getByRole('button', { name: 'Reply to Ivo' });
    expect(button).toHaveClass('ds-link', 'ds-link--reference');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a handled reference is plain text with a check and hidden words, not a button', () => {
    const { container } = render(<LinkButton variant="reference" handled handledLabel="No longer pending">Reply to Ivo</LinkButton>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('svg.ds-icon--12')).not.toBeNull();
    expect(container).toHaveTextContent('Reply to Ivo No longer pending');
    expect(container.querySelector('.ds-visually-hidden')).toHaveTextContent('No longer pending');
  });

  it('handled has no effect without the reference variant', () => {
    render(<LinkButton handled>Show more</LinkButton>);
    expect(screen.getByRole('button', { name: 'Show more' })).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<><LinkButton variant="reference">Reply to Ivo</LinkButton> <LinkButton variant="reference" handled handledLabel="No longer pending">Old item</LinkButton></>);
    await expectNoA11yViolations(container);
  });
});

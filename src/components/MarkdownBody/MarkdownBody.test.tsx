import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '../_internal/axe';
import { MarkdownBody } from './MarkdownBody';

describe('MarkdownBody', () => {
  it('wraps rendered content and can leave out the first heading', () => {
    const { container, rerender } = render(
      <MarkdownBody>
        <h1>Title</h1>
        <p>Body</p>
      </MarkdownBody>,
    );
    expect(container.firstElementChild).toHaveClass('ds-markdown');
    expect(container.firstElementChild).not.toHaveClass('ds-markdown--no-h1');
    rerender(
      <MarkdownBody hideFirstHeading>
        <h1>Title</h1>
        <p>Body</p>
      </MarkdownBody>,
    );
    expect(container.firstElementChild).toHaveClass('ds-markdown--no-h1');
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('inline renders a span with only inline content and keeps the usual attributes', () => {
    const { container } = render(
      <MarkdownBody inline data-testid="m" className="extra" hideFirstHeading>
        <p>
          Read <strong>this</strong>, run <code>npm test</code> and open <a href="https://example.com/spec">the spec</a>.
        </p>
      </MarkdownBody>,
    );
    const root = container.firstElementChild!;
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveClass('ds-markdown', 'ds-markdown--inline', 'extra');
    expect(root).not.toHaveClass('ds-markdown--no-h1');
    expect(screen.getByTestId('m')).toBe(root);
    expect(root.querySelector('strong')).not.toBeNull();
    expect(root.querySelector('code')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'the spec' })).toBeInTheDocument();
  });

  it('the block form stays a div', () => {
    const { container } = render(<MarkdownBody>Text</MarkdownBody>);
    expect(container.firstElementChild!.tagName).toBe('DIV');
    expect(container.firstElementChild).not.toHaveClass('ds-markdown--inline');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <MarkdownBody>
        <h2>Heading</h2>
        <p>
          Text with <a href="https://example.com">a link</a>.
        </p>
      </MarkdownBody>,
    );
    await expectNoA11yViolations(container);
  });
});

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

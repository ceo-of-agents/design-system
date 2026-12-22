import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

describe('MarkdownBody spacing (CSS contract)', () => {
  const css = readFileSync(join(__dirname, 'MarkdownBody.css'), 'utf8');
  it('gives h1 to h3 space above and below, and paragraphs and lists a gap, from tokens, with no parent class', () => {
    for (const h of ['h1', 'h2', 'h3']) expect(css).toMatch(new RegExp(`\\.ds-markdown ${h} \\{ margin: var\\(--_${h}-top, var\\(--space-\\d+\\)\\) 0 var\\(--_h-bottom, var\\(--space-\\d+\\)\\)`));
    expect(css).toMatch(/\.ds-markdown p,[\s\S]*?\{ margin: var\(--space-8\) 0 var\(--space-12\); \}/);
    expect(css).toMatch(/\.ds-markdown ol \{ padding-inline-start: var\(--space-24\); \}/);
    expect(css).toContain('.ds-markdown ul { list-style: disc; }');
    expect(css).not.toMatch(/\d+px/);
  });
  it('keeps words whole in table cells and scrolls a wide table instead of squeezing it', () => {
    expect(css).toContain('.ds-markdown table { display: block; max-width: 100%; overflow: auto;');
    expect(css).toMatch(/\.ds-markdown td \{ max-width: var\(--size-panel-side\); overflow-wrap: break-word; \}/);
    expect(css).toMatch(/\.ds-markdown :is\(th, td\) button \{ max-width: var\(--size-panel-side\);/);
    expect(css).toContain('.ds-chat-message--you .ds-chat-message__body:has(.ds-markdown table) { max-width: 100%; }');
    expect(css).toMatch(/\.ds-markdown table:focus-visible \{ outline: var\(--focus-width\) solid var\(--color-focus-ring\); outline-offset: var\(--focus-offset-inset\);/);
  });
  it('keeps a DS gap after a leading block', () => {
    expect(css).toContain('* + .ds-markdown:not(.ds-markdown--inline) { margin-block-start: var(--space-16); }');
  });
});

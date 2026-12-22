import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { isAmount } from './amounts';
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

describe('MarkdownBody amounts in table cells', () => {
  it.each([
    '€ 18,00', '€18,00', '18,00 €', '1 200', '1\u00a0200,50 €', '1.200,50 €', '$1,200.50', '$ 5', 'CHF 1\'200', 'EUR 30', '£ -5',
    '25 %', '+3,5%', '−12 %', '12 kg', '1,5 l', '80 m²', '21 °C', '3 mln €', '€ 1,5 mln', '12 €/kg', '€ 18,00 / mese', '10 x 15 cm', '10×15×3 mm', '~ 5 min', '40',
  ])('%s is an amount', (text) => expect(isAmount(text)).toBe(true));

  it.each([
    '', 'None', '12 marzo 2026', '12 March 2026', '12/03/2026', '3 people from Rome', '3 giorni', '+39 333 123 456', '02 1234 5678', '333 1234567',
    '2.4.1', 'v 2.4', '10 - 20 €', '€ 10-20', 'from € 5', '€ 18,00 per person', 'Route 66', '1 2 3',
  ])('%j is not an amount', (text) => expect(isAmount(text)).toBe(false));

  const table = (price: string) => (
    <table>
      <thead><tr><th>€ 1</th></tr></thead>
      <tbody>
        <tr><td><strong>€</strong> <code>{price}</code></td></tr>
        <tr><td>3 people from Rome</td></tr>
      </tbody>
    </table>
  );

  it('marks only the body cells that are an amount, also through bold and code, and leaves the text as it was', () => {
    const { container } = render(<MarkdownBody>{table('18,00')}</MarkdownBody>);
    const [amount, text] = container.querySelectorAll('td');
    expect(amount).toHaveAttribute('data-amount');
    expect(amount!.textContent).toBe('€ 18,00');
    expect(amount!.innerHTML).toBe('<strong>€</strong> <code>18,00</code>');
    expect(text).not.toHaveAttribute('data-amount');
    expect(container.querySelector('th')).not.toHaveAttribute('data-amount');
  });

  it('follows content that changes, as in a streaming message, and keeps the ref of the caller', async () => {
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(<MarkdownBody ref={ref}><p>Soon.</p></MarkdownBody>);
    expect(ref.current).toBe(container.firstElementChild);
    rerender(<MarkdownBody ref={ref}>{table('18,00')}</MarkdownBody>);
    const cell = () => container.querySelector('td');
    await waitFor(() => expect(cell()).toHaveAttribute('data-amount'));
    rerender(<MarkdownBody ref={ref}>{table('18,00 for each person')}</MarkdownBody>);
    await waitFor(() => expect(cell()).not.toHaveAttribute('data-amount'));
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
  it('keeps an amount cell on one line, and no other cell', () => {
    expect(css).toContain('.ds-markdown td[data-amount] { white-space: nowrap; }');
    expect(css.match(/white-space: nowrap/g)).toHaveLength(1);
  });
  it('keeps a DS gap after a leading block', () => {
    expect(css).toContain('* + .ds-markdown:not(.ds-markdown--inline) { margin-block-start: var(--space-16); }');
  });
});

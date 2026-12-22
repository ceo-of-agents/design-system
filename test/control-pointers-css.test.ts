import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for the pointer over controls: jsdom does not resolve cursors, so these prove the declarations. */
describe('pointer over controls (stylesheet contract)', () => {
  it.each(['checkbox', 'radio'])('the invisible native %s input shows the cursor of its control', (name) => {
    const file = `components/${name[0]!.toUpperCase()}${name.slice(1)}/${name[0]!.toUpperCase()}${name.slice(1)}.css`;
    const css = readSrc(file);
    expect(rule(css, `.ds-${name}__input`)).toContain('cursor: inherit');
    expect(rule(css, `.ds-${name}`)).toContain('cursor: pointer');
    expect(rule(css, `.ds-${name}:has(.ds-${name}__input:disabled)`)).toContain('cursor: not-allowed');
  });

  it('a web link in Markdown asks for the hand and has a hover state, the same as the Link component', () => {
    const css = readSrc('components/MarkdownBody/MarkdownBody.css');
    const thicker = 'text-decoration-thickness: var(--border-width-ring)';
    expect(rule(css, '.ds-markdown a')).toContain('cursor: pointer');
    expect(rule(css, '.ds-markdown a:hover')).toContain(thicker);
    expect(readSrc('components/Link/Link.css')).toContain(thicker);
  });
});

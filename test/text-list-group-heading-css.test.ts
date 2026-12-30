import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for TextList and GroupHeading: jsdom does not paint, so these prove what each rule declares. */
const list = readSrc('components/TextList/TextList.css');
const heading = readSrc('components/GroupHeading/GroupHeading.css');

describe('text list and group heading', () => {
  it('the list stops at the reading width, set where the ui font is, and wraps long words', () => {
    const body = rule(list, '.ds-text-list');
    expect(body).toContain('max-width: var(--size-reading-max)');
    expect(body).toContain('font: var(--font-ui)');
    expect(body).toContain('overflow-wrap: anywhere');
  });

  it('the note wraps under the title, on one baseline otherwise', () => {
    const body = rule(heading, '.ds-group-heading');
    expect(body).toContain('flex-wrap: wrap');
    expect(body).toContain('align-items: baseline');
  });
});

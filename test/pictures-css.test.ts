import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for pictures: jsdom does not paint, so these prove which tokens and limits are declared. */
describe('picture tile and group (stylesheet contract)', () => {
  const css = readSrc('components/Picture/Picture.css');

  it('sizes a single picture from the size.picture tokens, with no crop', () => {
    expect(rule(css, '.ds-picture')).toContain('--_cap: var(--size-picture-max-width)');
    expect(css).toContain('max(var(--size-picture-min-width), calc(min(var(--_cap), var(--_fit)) + var(--_inset)))');
    expect(rule(css, '.ds-picture__stage')).toContain('min-height: var(--size-picture-min-height)');
    expect(css).not.toContain('object-fit: cover');
  });

  it('the room of a backing is inside the size, and the waiting skeleton covers it', () => {
    expect(rule(css, '.ds-picture--backed')).toContain('--_pad: var(--space-12)');
    expect(rule(css, '.ds-picture__stage')).toContain('padding: var(--_pad)');
    expect(rule(css, '.ds-picture__wait')).toContain('position: absolute');
    expect(rule(css, '.ds-picture__wait')).toContain('inset: 0');
  });

  it('draws the backings from their tokens', () => {
    expect(rule(css, '.ds-picture__stage--light')).toContain('var(--color-picture-backing-light)');
    expect(rule(css, '.ds-picture__stage--dark')).toContain('var(--color-picture-backing-dark)');
  });

  it('a group has equal 4 to 3 stages, 2 columns, and 3 by container width', () => {
    expect(rule(css, '.ds-picture-group--many .ds-picture__stage')).toContain('aspect-ratio: 4 / 3');
    expect(css).toContain('container: ds-pictures / inline-size');
    expect(css).toContain('@container ds-pictures (min-width: 560px)');
  });

  it('a skeleton while loading waits for the spinner delay', () => {
    expect(rule(css, '.ds-picture--loading .ds-picture__wait')).toContain('var(--motion-delay-spinner)');
  });
});

describe('picture motion (stylesheet contract)', () => {
  it('the zoom scales in base and move, and not at all under reduced motion', () => {
    const css = readSrc('components/Lightbox/Lightbox.css');
    expect(rule(css, '.ds-lightbox__picture[data-scaling]')).toContain('var(--motion-duration-base) var(--motion-easing-move)');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.ds-lightbox__picture\[data-scaling\] \{ animation: none; \}/);
  });

  it('a picture only fades in, over one frame under reduced motion', () => {
    const css = readSrc('components/Picture/Picture.css');
    expect(rule(css, '.ds-picture__image')).toContain('animation: ds-fade-in var(--motion-duration-fast)');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.ds-picture__image,[^{]*\{ animation-duration: var\(--motion-duration-frame\); \}/);
  });
});

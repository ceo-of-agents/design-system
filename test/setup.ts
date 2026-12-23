import '@testing-library/jest-dom/vitest';

// jsdom's `:focus-visible` depends on events fired by earlier tests of the file, not on how focus moved. Here the focused
// element always matches, as after the keyboard; a test of focus moved after the pointer mocks `matches`.
// Some test files run without a DOM.
if (typeof Element !== 'undefined') {
  const matches = Element.prototype.matches;
  Element.prototype.matches = function (this: Element, selector: string) {
    return selector === ':focus-visible' ? this === this.ownerDocument.activeElement : matches.call(this, selector);
  };
}

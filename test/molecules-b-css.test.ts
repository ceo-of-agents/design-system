import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for the group B molecules: jsdom does not paint, so these prove which tokens each rule declares. */
const files = {
  overlay: 'components/_internal/overlay.css',
  menu: 'components/Menu/Menu.css',
  popover: 'components/Popover/Popover.css',
  toast: 'components/Toast/Toast.css',
  banner: 'components/Banner/Banner.css',
  confirmBar: 'components/ConfirmBar/ConfirmBar.css',
  dialog: 'components/Dialog/Dialog.css',
  lightbox: 'components/Lightbox/Lightbox.css',
} as const;
const css = Object.fromEntries(Object.entries(files).map(([name, path]) => [name, readSrc(path)])) as Record<keyof typeof files, string>;

describe('overlay surface, menu and popover', () => {
  it('the shared overlay surface is bg.overlay with the edge border, shadow.sm and radius.lg', () => {
    const body = rule(css.overlay, '.ds-overlay-surface');
    expect(body).toContain('background: var(--color-bg-overlay)');
    expect(body).toContain('border: var(--border-width-hairline) solid var(--color-border-edge)');
    expect(body).toContain('box-shadow: var(--shadow-sm)');
    expect(body).toContain('border-radius: var(--radius-lg)');
  });

  it('the menu sits on z.dropdown, is at least 200 wide and pads by space.8', () => {
    const body = rule(css.menu, '.ds-menu');
    expect(body).toContain('z-index: var(--z-dropdown)');
    expect(body).toContain('min-width: var(--size-menu-min)');
    expect(body).toContain('padding: var(--space-8)');
    expect(body).toContain('max-width: min(calc(var(--size-menu-min) * 2), calc(100% - var(--space-16)))');
  });

  it('items are control.md high, radius.sm, and hover and keyboard focus share the soft fill', () => {
    expect(rule(css.menu, '.ds-menu__item')).toContain('min-height: var(--size-control-md)');
    expect(rule(css.menu, '.ds-menu__item')).toContain('border-radius: var(--radius-sm)');
    const selector = '.ds-menu__item:hover:not([aria-disabled="true"]),\n.ds-menu__item:focus,\n.ds-menu__item.is-hover,\n.ds-menu__item.is-focus';
    const body = rule(css.menu, selector);
    expect(body).toContain('background: var(--color-bg-soft)');
    expect(body).toContain('outline: none');
  });

  it('description is muted, danger uses the danger fg and icon, disabled uses the disabled text', () => {
    expect(rule(css.menu, '.ds-menu__desc')).toContain('color: var(--color-text-muted)');
    expect(rule(css.menu, '.ds-menu__item--danger')).toContain('color: var(--color-status-danger-fg)');
    expect(rule(css.menu, '.ds-menu__item--danger .ds-menu__icon')).toContain('color: var(--color-status-danger-icon)');
    expect(css.menu).toMatch(/\[aria-disabled="true"\][^{]*\{[^}]*color: var\(--color-text-disabled\)/);
  });

  it('the popover is 300 wide with space.16 padding, above the page on z.dropdown', () => {
    const body = rule(css.popover, '.ds-popover');
    expect(body).toContain('width: var(--size-popover)');
    expect(body).toContain('padding: var(--space-16)');
    expect(body).toContain('z-index: var(--z-dropdown)');
  });

  it('menu and popover enter with the appear curve and fast duration, and fade only under reduced motion', () => {
    for (const sheet of [css.menu, css.popover]) {
      expect(sheet).toContain('var(--motion-duration-fast) var(--motion-easing-appear)');
      expect(sheet).toContain('var(--motion-easing-exit)');
      expect(sheet).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*motion-duration-frame/);
    }
  });
});

describe('toast and stack', () => {
  it('the toast is the overlay surface: bg.overlay, edge, shadow.lg, radius.lg, 340 wide', () => {
    const body = rule(css.toast, '.ds-toast');
    expect(body).toContain('background: var(--color-bg-overlay)');
    expect(body).toContain('box-shadow: var(--shadow-lg)');
    expect(body).toContain('border-radius: var(--radius-lg)');
    expect(body).toContain('width: var(--size-toast)');
    expect(body).toContain('min-height: calc(var(--size-control-sm) + var(--space-16))');
    expect(body).toContain('padding: var(--space-8) var(--space-8) var(--space-8) var(--space-16)');
  });

  it('only the mark carries a status hue; the body stays text.primary', () => {
    expect(rule(css.toast, '.ds-toast')).toContain('color: var(--color-text-primary)');
    expect(rule(css.toast, '.ds-toast--success .ds-toast__mark')).toContain('color: var(--color-status-success-icon)');
    expect(rule(css.toast, '.ds-toast--error .ds-toast__mark')).toContain('color: var(--color-status-danger-icon)');
    expect(css.toast).not.toMatch(/\.ds-toast--(success|error)\s*\{/);
  });

  it('the stack is bottom right, space.24 from the edges, on z.toast', () => {
    const body = rule(css.toast, '.ds-toast-stack');
    expect(body).toContain('right: var(--space-24)');
    expect(body).toContain('bottom: var(--space-24)');
    expect(body).toContain('z-index: var(--z-toast)');
  });

  it('the toast rises by motion.distance.md, the gap folds with motion.duration.fold, reduced motion only fades', () => {
    expect(rule(css.toast, '.ds-toast')).toContain('var(--motion-duration-base) var(--motion-easing-appear)');
    expect(rule(css.toast, '.ds-toast')).toContain('--_dy: var(--motion-distance-md)');
    expect(rule(css.toast, '.ds-toast-stack__slot')).toContain('var(--motion-duration-fold)');
    expect(css.toast).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*--_dy: 0/);
  });
});

describe('banner and confirm bar', () => {
  it('tones use the status backgrounds and icons, neutral uses bg.soft with secondary text', () => {
    expect(rule(css.banner, '.ds-banner')).toContain('background: var(--color-status-warning-bg)');
    expect(rule(css.banner, '.ds-banner__icon')).toContain('color: var(--color-status-warning-icon)');
    expect(rule(css.banner, '.ds-banner--danger')).toContain('background: var(--color-status-danger-bg)');
    expect(rule(css.banner, '.ds-banner--danger .ds-banner__icon')).toContain('color: var(--color-status-danger-icon)');
    expect(rule(css.banner, '.ds-banner--neutral')).toContain('background: var(--color-bg-soft)');
    expect(rule(css.banner, '.ds-banner--neutral .ds-banner__icon')).toContain('color: var(--color-text-secondary)');
    expect(rule(css.banner, '.ds-banner')).toContain('color: var(--color-text-primary)');
    expect(rule(css.banner, '.ds-banner')).toContain('border-radius: var(--radius-md)');
  });

  it('the confirm bar sits on bg.soft, radius.xl, with the same padding as the banner', () => {
    const body = rule(css.confirmBar, '.ds-confirm-bar');
    expect(body).toContain('border-radius: var(--radius-xl)');
    expect(body).toContain('background: var(--color-bg-soft)');
    expect(body).toContain('padding: var(--space-8) var(--space-8) var(--space-8) var(--space-16)');
    expect(body).toContain('min-height: calc(var(--size-control-sm) + var(--space-16))');
  });

  it('the confirm bar wraps by its own width: the buttons never shrink and end the row', () => {
    expect(rule(css.confirmBar, '.ds-confirm-bar')).toContain('container: ds-confirm-bar / inline-size');
    expect(rule(css.confirmBar, '.ds-confirm-bar')).toContain('flex-wrap: wrap');
    const text = rule(css.confirmBar, '.ds-confirm-bar__text');
    expect(text).toContain('flex: 1 1 auto');
    expect(text).toContain('padding-block: calc((var(--size-control-sm) - 1lh) / 2)');
    const actions = rule(css.confirmBar, '.ds-confirm-bar__actions');
    expect(actions).toContain('flex: 0 0 auto');
    expect(actions).toContain('flex-wrap: wrap');
    expect(actions).toContain('justify-content: flex-end');
    expect(actions).toContain('max-width: 100%');
    expect(actions).toContain('margin-inline-start: auto');
    expect(css.confirmBar).toMatch(/@container ds-confirm-bar \(width >= 560px\) \{\s*\.ds-confirm-bar__text \{ flex: 1 1 0; \}/);
  });

  it('neither casts a shadow: only the overlay carries one (rule 7.5)', () => {
    expect(css.banner).not.toContain('box-shadow');
    expect(css.confirmBar).not.toContain('box-shadow');
  });
});

describe('dialog and lightbox', () => {
  it('the scrim is bg.scrim on z.modal; the surface is the overlay with shadow.lg and radius.xl', () => {
    expect(rule(css.dialog, '.ds-scrim')).toContain('background: var(--color-bg-scrim)');
    expect(rule(css.dialog, '.ds-scrim')).toContain('z-index: var(--z-modal)');
    expect(rule(css.dialog, '.ds-scrim')).toContain('padding: var(--space-56) var(--space-40)');
    const body = rule(css.dialog, '.ds-dialog');
    expect(body).toContain('background: var(--color-bg-overlay)');
    expect(body).toContain('box-shadow: var(--shadow-lg)');
    expect(body).toContain('border-radius: var(--radius-xl)');
    expect(body).toContain('padding: var(--space-24)');
    expect(body).toContain('max-height: 100%');
    expect(body).toContain('width: var(--size-modal-sm)');
  });

  it('the lg size is 640 wide', () => {
    expect(rule(css.dialog, '.ds-dialog--lg')).toContain('width: var(--size-modal-lg)');
  });

  it('the body is secondary text and scrolls; head and actions do not shrink', () => {
    expect(rule(css.dialog, '.ds-dialog__body')).toContain('color: var(--color-text-secondary)');
    expect(rule(css.dialog, '.ds-dialog__body')).toContain('overflow: auto');
    expect(rule(css.dialog, '.ds-dialog__head')).toContain('flex: none');
    expect(rule(css.dialog, '.ds-dialog__actions')).toContain('flex: none');
  });

  it('actions gap by space.8 and sit space.24 below; the title is type.title', () => {
    expect(rule(css.dialog, '.ds-dialog__actions')).toContain('gap: var(--space-8)');
    expect(rule(css.dialog, '.ds-dialog__actions')).toContain('margin-top: var(--space-24)');
    expect(rule(css.dialog, '.ds-dialog__title')).toContain('font: var(--font-title)');
  });

  it('the command is code type on bg.soft', () => {
    const body = rule(css.dialog, '.ds-dialog__command');
    expect(body).toContain('font: var(--font-code)');
    expect(body).toContain('background: var(--color-bg-soft)');
  });

  it('opens with fade plus a rise of motion.distance.sm, and a one-frame fade under reduced motion', () => {
    expect(rule(css.dialog, '.ds-dialog')).toContain('--_dy: var(--motion-distance-sm)');
    expect(rule(css.dialog, '.ds-dialog')).toContain('var(--motion-duration-base) var(--motion-easing-appear)');
    expect(css.dialog).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*motion-duration-frame/);
  });

  it('the lightbox counter chip sits on bg.overlay, and the controls are inside the scrim', () => {
    const body = rule(css.lightbox, '.ds-lightbox .ds-lightbox__counter');
    expect(body).toContain('background: var(--color-bg-overlay)');
    expect(body).toContain('color: var(--color-text-primary)');
  });
});

describe('colour meaning (brand rule 7)', () => {
  it('no group B stylesheet uses the you (violet) or live (teal) tokens', () => {
    for (const sheet of Object.values(css)) {
      expect(sheet).not.toMatch(/--color-(you|live)-/);
    }
  });

  it('status hues only appear in status parts: banners, error menu items and toast marks', () => {
    for (const [name, sheet] of Object.entries(css)) {
      if (['banner', 'toast', 'menu'].includes(name)) continue;
      expect(sheet, name).not.toMatch(/--color-status-(success|warning|danger)/);
    }
  });

  it('a menu item keeps an inset focus ring on keyboard focus', () => {
    const body = rule(css.menu, '.ds-menu__item:focus-visible,\n.ds-menu__item.is-focus');
    expect(body).toContain('outline: var(--focus-width) solid var(--color-focus-ring)');
    expect(body).toContain('outline-offset: calc(var(--focus-width) * -1)');
  });
});

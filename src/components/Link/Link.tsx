import { forwardRef } from 'react';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Opens in a new tab with `rel="noopener noreferrer"`. */
  external?: boolean;
}

const allowedSchemes = ['https:', 'mailto:'];
const warned = new Set<string>();

/** True for `https:`, `mailto:`, relative paths and `#` fragments. Every other scheme is refused. */
export function isSafeHref(href: string): boolean {
  // Browsers ignore tabs, newlines and leading control characters inside a scheme ("java\nscript:").
  // eslint-disable-next-line no-control-regex
  const compact = href.replace(/[\u0000-\u0020]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact)?.[1];
  if (scheme) return allowedSchemes.includes(`${scheme.toLowerCase()}:`);
  // A protocol-relative URL ("//host") would inherit the page scheme, so it is not a plain relative path.
  return !compact.startsWith('//');
}

/** True for an `https:` link to an origin other than the page's. */
function isCrossOrigin(href: string): boolean {
  try {
    const url = new URL(href.trim());
    if (url.protocol !== 'https:') return false;
    return typeof window === 'undefined' || url.origin !== window.location.origin;
  } catch {
    return false;
  }
}

/** `process` does not exist in a browser or an Electron renderer bundle, so read it defensively. */
function isDevelopment(): boolean {
  return typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';
}

function warnUnsafe(href: string) {
  if (!isDevelopment() || warned.has(href)) return;
  warned.add(href);
  console.warn(`Link: "${href}" is not an https:, mailto:, relative or # link, so it is shown as plain text.`);
}

/**
 * An anchor for `https:`, `mailto:`, relative and `#` hrefs only. Any other scheme (`http:`, `javascript:`,
 * `file:`, `data:` and so on) renders the children as plain text, with a development-only console warning.
 * An `https:` link to another origin gets `rel="noopener noreferrer"`.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { external = false, className, rel, target, href, children, ...rest },
  ref,
) {
  if (href !== undefined && !isSafeHref(href)) {
    warnUnsafe(href);
    return <span>{children}</span>;
  }
  const guarded = external || (href !== undefined && isCrossOrigin(href));
  const relTokens = [...new Set([...(guarded ? ['noopener', 'noreferrer'] : []), ...(rel ? rel.split(/\s+/).filter(Boolean) : [])])];
  return (
    <a
      {...rest}
      ref={ref}
      href={href}
      target={external ? (target ?? '_blank') : target}
      rel={relTokens.length ? relTokens.join(' ') : undefined}
      className={cx('ds-link', className)}
    >
      {children}
    </a>
  );
});

export interface LinkButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * `reference`: an item, decision or chapter reference inside a message or a note. Pass the title as the children,
   * never a code or record number. Without it the button is a plain link-styled text action.
   */
  variant?: 'reference';
  /**
   * Reference only: the item is no longer pending. It is drawn as secondary text with a check icon, and is neither a
   * button nor a link. Use it for item references only; decision and chapter references stay buttons.
   */
  handled?: boolean;
  /** Reference only, with `handled`: visually hidden words after the title ("No longer pending"). */
  handledLabel?: string;
}

/**
 * A button that looks like a link, for in-app text actions such as "Show more". It takes no `href`; navigation uses `Link`.
 * With `variant="reference"` it shows an item's title only, and `handled` turns it into plain secondary text with a check.
 */
export const LinkButton = forwardRef<HTMLButtonElement, LinkButtonProps>(function LinkButton(
  { className, type = 'button', variant, handled = false, handledLabel, children, ...rest },
  ref,
) {
  if (variant === 'reference' && handled) {
    return (
      <span className={cx('ds-link-reference--handled', className)}>
        <Icon name="check" size={12} />
        {children}
        {handledLabel ? <span className="ds-visually-hidden"> {handledLabel}</span> : null}
      </span>
    );
  }
  return (
    <button {...rest} ref={ref} type={type} className={cx('ds-link', 'ds-link--button', variant === 'reference' && 'ds-link--reference', className)}>
      {children}
    </button>
  );
});

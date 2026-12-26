import { useLayoutEffect, useRef, useState } from 'react';
import type { ClipboardEvent } from 'react';
import type { PermissionCardCode } from './PermissionCard';

export interface PermissionCodeProps {
  code: PermissionCardCode;
  /** Shown under the block while it scrolls. */
  scrollLabel?: string;
  /** The sentence that names the block while it is a scrolling region. */
  labelledBy: string;
  /** Id of the text itself, to name something else after it. */
  textId?: string;
}

/**
 * The thing asked for, or saved, as code. Plain text only. Whole and unshortened: past `size.code.max-height` it scrolls
 * inside, and only then is a focusable region. Parts of a one-line command are drawn on their own lines by CSS, so no
 * character is added, and a copy from inside the block gives the original text.
 */
export function PermissionCode({ code, scrollLabel, labelledBy, textId }: PermissionCodeProps) {
  const blockRef = useRef<HTMLPreElement>(null);
  const [overflows, setOverflows] = useState(false);
  const content = JSON.stringify(code.text);

  // New text starts at the top.
  useLayoutEffect(() => {
    if (blockRef.current) blockRef.current.scrollTop = 0;
  }, [content]);

  useLayoutEffect(() => {
    const block = blockRef.current;
    if (!block) return undefined;
    const measure = () => setOverflows(block.scrollHeight > block.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(block);
    if (block.firstElementChild) observer.observe(block.firstElementChild);
    return () => observer.disconnect();
  }, [content]);

  // The browser would put a line break between drawn parts: the range's own text has none.
  const copy = (event: ClipboardEvent<HTMLPreElement>) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const block = event.currentTarget;
    if (!block.contains(range.startContainer) || !block.contains(range.endContainer)) return;
    event.clipboardData.setData('text/plain', range.toString());
    event.preventDefault();
  };

  return (
    <div className="ds-permission-code">
      {code.label ? <span className="ds-permission-code__label">{code.label}</span> : null}
      <pre
        ref={blockRef}
        dir="ltr"
        className="ds-permission-code__block"
        onCopy={copy}
        {...(overflows ? { role: 'region', tabIndex: 0, 'aria-labelledby': labelledBy } : {})}
      >
        <code id={textId} className="ds-permission-code__text">
          {typeof code.text === 'string'
            ? code.text
            : code.text.map((part, index) => (
                <span key={index} className="ds-permission-code__line">
                  {part}
                </span>
              ))}
        </code>
      </pre>
      {overflows && scrollLabel ? <p className="ds-permission-code__small">{scrollLabel}</p> : null}
    </div>
  );
}

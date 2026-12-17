import { cloneElement, useCallback, useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Tooltip } from '../Tooltip/Tooltip';
import type { TooltipPlacement } from '../Tooltip/Tooltip';
import { cx } from './refs';
import './truncation.css';

/** True while the element's text is cut off by an ellipsis. Measured on mount, on resize and on content change. */
export function useIsTruncated(node: HTMLElement | null, watch?: unknown): boolean {
  const [truncated, setTruncated] = useState(false);
  const measure = useCallback(() => {
    if (node) setTruncated(node.scrollWidth > node.clientWidth);
  }, [node]);
  useEffect(() => {
    measure();
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, measure, watch]);
  return truncated;
}

export interface TruncationTooltipProps {
  /** The full text, shown in a tooltip only while the visible text is truncated. */
  content: ReactNode;
  placement?: TooltipPlacement;
  /** The one element that truncates (it must carry `overflow: hidden` and an ellipsis). */
  children: ReactElement<{ ref?: unknown; className?: string }>;
  /** Class on the anchor that wraps the element when the tooltip is active. */
  className?: string;
  /** Re-measure when this value changes (for example the text). */
  watch?: unknown;
}

/** Wraps a truncating element in a Tooltip with the full text, and only while it is truncated. */
export function TruncationTooltip({ content, placement = 'top', children, className, watch }: TruncationTooltipProps) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const truncated = useIsTruncated(node, watch);
  const child = cloneElement(children, { ref: setNode } as Record<string, unknown>);
  return truncated ? (
    <Tooltip content={content} placement={placement} className={cx('ds-truncate-anchor', className)}>
      {child}
    </Tooltip>
  ) : (
    child
  );
}

/** Splits a file name so the end (extension and a few letters before it) stays visible when the start is cut. */
export function splitFileName(name: string): { start: string; end: string } {
  const dot = name.lastIndexOf('.');
  const keep = dot > 0 && name.length - dot <= 8 ? Math.min(dot, 3) + (name.length - dot) : 6;
  if (name.length <= keep + 1) return { start: name, end: '' };
  return { start: name.slice(0, name.length - keep), end: name.slice(name.length - keep) };
}

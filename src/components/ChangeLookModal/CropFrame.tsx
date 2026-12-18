import { useEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { cx } from '../_internal/refs';
import { clampCrop, cropKey, displayBox, DEFAULT_MAX_ZOOM, panBy, zoomTo } from './crop-math';
import type { CropValue } from './crop-math';

export interface CropFrameProps {
  src: string;
  crop: CropValue;
  maxZoom?: number;
  /** The picture's size in pixels (a square until it is known). */
  imageWidth: number;
  imageHeight: number;
  /** Called with the picture's natural size once it has loaded. */
  onImageLoad?: (width: number, height: number) => void;
  circle?: boolean;
  label?: string;
  describedBy?: string;
  onChange: (crop: CropValue) => void;
}

/** The crop window: drag to move the picture, arrow keys move it, plus and minus (and a wheel or pinch on a trackpad) zoom. The picture always covers the frame. */
export function CropFrame({ src, crop, maxZoom = DEFAULT_MAX_ZOOM, imageWidth: width, imageHeight: height, onImageLoad, circle, label, describedBy, onChange }: CropFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const current = clampCrop(width, height, crop, maxZoom);
  const latest = useRef({ current, width, height, maxZoom, onChange });
  latest.current = { current, width, height, maxZoom, onChange };

  // A wheel (a trackpad pinch arrives as ctrl + wheel) zooms. It needs a listener that is not passive so the page does not scroll.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { current: c, width: w, height: h, maxZoom: max, onChange: change } = latest.current;
      change(zoomTo(w, h, c, c.zoom + (event.ctrlKey ? -event.deltaY * 0.01 : -event.deltaY * 0.002), max));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = cropKey(width, height, current, event.key, event.shiftKey, maxZoom);
    if (!next) return;
    event.preventDefault();
    onChange(next);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!last.current) return;
    const rect = frame.current?.getBoundingClientRect();
    const size = rect && rect.width > 0 ? rect.width : 1;
    const dx = (event.clientX - last.current.x) / size;
    const dy = (event.clientY - last.current.y) / (rect && rect.height > 0 ? rect.height : 1);
    last.current = { x: event.clientX, y: event.clientY };
    onChange(panBy(width, height, current, dx, dy, maxZoom));
  };
  const box = displayBox(width, height, current, maxZoom);
  return (
    <div
      ref={frame}
      role="group"
      tabIndex={0}
      aria-label={label}
      aria-describedby={describedBy}
      className={cx('ds-look__crop', circle && 'is-circle')}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // No pointer capture here (for example in a test).
        }
        last.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => {
        last.current = null;
      }}
      onPointerCancel={() => {
        last.current = null;
      }}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className="ds-look__crop-img"
        style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` }}
        onLoad={(event) => onImageLoad?.(event.currentTarget.naturalWidth || 1, event.currentTarget.naturalHeight || 1)}
      />
    </div>
  );
}

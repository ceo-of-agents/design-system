import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { hslToHex, thumbPosition, wheelKey, wheelPoint } from './colour-math';
import type { Hsl } from './colour-math';

export interface ColourWheelProps {
  hsl: Hsl;
  label?: string;
  /** The value in words. Default: the hex. */
  valueText: string;
  onChange: (hsl: Hsl) => void;
}

/** The hue and saturation disc. Drag or arrow keys; Shift with the arrows changes the saturation. The lightness is a separate slider. */
export function ColourWheel({ hsl, label, valueText, onChange }: ColourWheelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const latest = useRef(hsl);
  latest.current = hsl;
  const at = (event: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const radius = rect.width / 2;
    const point = wheelPoint(event.clientX - (rect.left + radius), event.clientY - (rect.top + rect.height / 2), radius);
    onChange({ ...latest.current, ...point });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = wheelKey(hsl, event.key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    onChange(next);
  };
  const position = thumbPosition(hsl.hue, hsl.saturation);
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hsl.hue)}
      aria-valuetext={valueText}
      className="ds-look__wheel"
      style={{ background: 'radial-gradient(circle closest-side, hsl(0 0% 50%), hsl(0 0% 50% / 0)), conic-gradient(hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(0 100% 50%))' }}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        dragging.current = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // No pointer capture here (for example in a test): the drag still follows the pointer while it stays over the wheel.
        }
        at(event);
      }}
      onPointerMove={(event) => {
        if (dragging.current) at(event);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    >
      <span className="ds-look__wheel-thumb" style={{ left: `${position.left}%`, top: `${position.top}%`, background: hslToHex(hsl) }} />
    </div>
  );
}

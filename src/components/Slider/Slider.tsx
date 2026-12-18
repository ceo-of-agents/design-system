import { useId } from 'react';
import { cx } from '../_internal/refs';

export interface SliderProps {
  /** The quantity the slider sets ("Zoom"). It is the accessible name. */
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  /** The value in words the person uses ("1.5x"); it becomes `aria-valuetext`. */
  valueText?: string;
  id?: string;
  className?: string;
}

/** A native range input restyled: a 4 px track and a 16 px round thumb. Arrow keys, Page Up and Down, Home and End are native. */
export function Slider({ label, value, min = 0, max = 100, step = 1, onChange, disabled = false, valueText, id, className }: SliderProps) {
  const auto = useId();
  return (
    <input
      type="range"
      id={id ?? auto}
      className={cx('ds-slider', className)}
      aria-label={label}
      aria-valuetext={valueText}
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(event) => onChange?.(Number(event.currentTarget.value))}
    />
  );
}

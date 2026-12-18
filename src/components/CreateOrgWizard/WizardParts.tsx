import type { ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { cx } from '../_internal/refs';

export interface WizardSubheadProps {
  children: ReactNode;
  /** The heading level. Default 3, under the step's `<h2>`. */
  level?: 3 | 4;
  id?: string;
  className?: string;
}

/** A small heading inside a step ("What you will need"). */
export function WizardSubhead({ children, level = 3, id, className }: WizardSubheadProps) {
  const Tag = level === 3 ? 'h3' : 'h4';
  return (
    <Tag id={id} className={cx('ds-wizard-subhead', className)}>
      {children}
    </Tag>
  );
}

export interface WizardHelpProps {
  children: ReactNode;
  id?: string;
  className?: string;
}

/** A line of muted help text under a title or a heading. Link it from a control with `aria-describedby` and `id`. */
export function WizardHelp({ children, id, className }: WizardHelpProps) {
  return (
    <p id={id} className={cx('ds-wizard-help', className)}>
      {children}
    </p>
  );
}

export interface WizardBodyProps {
  /** One string or node per paragraph. */
  paragraphs?: ReactNode[];
  /** Or your own markup (`<p>`, `<ul>`) for a longer explanation. */
  children?: ReactNode;
  className?: string;
}

/** The text of a long explanatory step: body type, a readable line length and a steady gap between paragraphs. */
export function WizardBody({ paragraphs, children, className }: WizardBodyProps) {
  return (
    <div className={cx('ds-wizard-body', className)}>
      {paragraphs?.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
      {children}
    </div>
  );
}

/** True when a ReactNode prop holds something to draw (not empty, false or null). */
export function hasContent(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== '';
}

/** The field error look (icon plus danger text) for a whole step part. Link it from the group with `aria-describedby` and `id`. */
export function WizardFieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div aria-live="polite">
      <p id={id} className="ds-field__error">
        <Icon name="alert" size={16} className="ds-field__error-icon" />
        <span>{children}</span>
      </p>
    </div>
  );
}

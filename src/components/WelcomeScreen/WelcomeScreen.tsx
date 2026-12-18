import type { ReactNode } from 'react';
import { Button } from '../Button/Button';

export interface WelcomeScreenProps {
  /** The flat logo mark, drawn directly on the page at `size.logo.mark-welcome`. Decorative: pass an `<img alt="">` or an `<svg>`. */
  logo: ReactNode;
  /** "Welcome to CEO of Agents". */
  title: string;
  /** "Run your own small company of AI helpers by talking to your chief of staff." */
  subtitle: string;
  createLabel: string;
  openLabel: string;
  onCreate?: () => void;
  onOpen?: () => void;
  /** The hint paragraph under the buttons. */
  hint: string;
}

/** The app's first screen: a centred column with the mark, the title, one primary and one quiet button. No illustration. */
export function WelcomeScreen({ logo, title, subtitle, createLabel, openLabel, onCreate, onOpen, hint }: WelcomeScreenProps) {
  return (
    <main className="ds-welcome">
      <div className="ds-welcome__logo" aria-hidden="true">
        {logo}
      </div>
      <h1 className="ds-welcome__title">{title}</h1>
      <p className="ds-welcome__subtitle">{subtitle}</p>
      <div className="ds-welcome__actions">
        <Button variant="primary" onClick={onCreate}>
          {createLabel}
        </Button>
        <Button variant="quiet" onClick={onOpen}>
          {openLabel}
        </Button>
      </div>
      <p className="ds-welcome__hint">{hint}</p>
    </main>
  );
}

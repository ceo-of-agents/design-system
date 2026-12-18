import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { CommandBox } from '../CommandBox/CommandBox';
import type { CommandBoxProps } from '../CommandBox/CommandBox';
import { Link } from '../Link/Link';

export interface PrereqCheck {
  id: string;
  /** The check's sentence ("Claude Code is not signed in."). */
  text: string;
  /** The command that fixes it, in a command box. */
  command?: CommandBoxProps;
  /** The check's one action ("Sign in", "Install"). Always quiet: the banner shares its view with the composer. */
  actionLabel?: string;
  /** Label while it runs ("Installing…"). */
  actionLoadingLabel?: string;
  actionLoading?: boolean;
  onAction?: () => void;
  /** A download or guide link. */
  linkLabel?: string;
  linkHref?: string;
}

export interface PrereqBannerProps {
  /** "Work is paused until this is fixed." */
  title: string;
  checks: PrereqCheck[];
  /** "Check again": the last row. */
  checkAgainLabel: string;
  onCheckAgain?: () => void;
  checkingAgain?: boolean;
}

/**
 * Shown inside the org body, between the top bar and the content, only for an org that passed the checks before and now
 * fails one. A first-time failure shows the Get ready screen instead. Every row pairs the problem with its fix.
 */
export function PrereqBanner({ title, checks, checkAgainLabel, onCheckAgain, checkingAgain = false }: PrereqBannerProps) {
  return (
    <Banner role="alert" className="ds-prereq" actionLabel={checkAgainLabel} onAction={onCheckAgain} actionBusy={checkingAgain}>
      <span className="ds-prereq__title">{title}</span>
      <ul className="ds-prereq__list">
        {checks.map((check) => (
          <li key={check.id} className="ds-prereq__row">
            <span>{check.text}</span>
            {check.command ? <CommandBox {...check.command} /> : null}
            {check.actionLabel || check.linkHref ? (
              <span className="ds-prereq__actions">
                {check.actionLabel ? (
                  <Button size="sm" variant="quiet" loading={check.actionLoading} onClick={check.onAction}>
                    {check.actionLoading && check.actionLoadingLabel ? check.actionLoadingLabel : check.actionLabel}
                  </Button>
                ) : null}
                {check.linkHref && check.linkLabel ? (
                  <Link href={check.linkHref} external>
                    {check.linkLabel}
                  </Link>
                ) : null}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </Banner>
  );
}

import { useId } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import { CommandBox } from '../CommandBox/CommandBox';
import type { CommandBoxProps } from '../CommandBox/CommandBox';
import { Icon } from '../Icon/Icon';
import { Link } from '../Link/Link';
import { LoadingView } from '../LoadingView/LoadingView';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx } from '../_internal/refs';

export type ReadyTone = 'done' | 'action' | 'failed' | 'checking' | 'waiting' | 'optional' | 'signing-in';

export interface ReadyAction {
  id: string;
  label: string;
  /** Label while it runs ("Installing…"). */
  loadingLabel?: string;
  loading?: boolean;
  /** `ghost` for Cancel; any other action is quiet unless it is the screen's primary. */
  ghost?: boolean;
  onClick?: () => void;
}

export interface ReadyRow {
  id: string;
  tone: ReadyTone;
  /** What the item is for ("Claude Code: the engine that runs your chief of staff."). */
  purpose: string;
  /** The state in a sentence. */
  text?: string;
  /** Muted hint lines. */
  hints?: string[];
  /** The state word on its own line, and the accessible name of the mark ("Done", "Needs your action"). */
  stateWord: string;
  command?: CommandBoxProps;
  link?: { label: string; href: string };
  /** Quiet or primary buttons; the first action of the first row that needs you becomes the screen's one primary. */
  actions?: ReadyAction[];
  /** Extra content under the row (an add-on failure block, the sign-in steps). */
  children?: ReactNode;
}

export interface GetReadyScreenProps {
  /** "Get ready". */
  title: string;
  subtitle: string;
  rows: ReadyRow[];
  /** The footer status ("1 thing left", "Everything is ready."). */
  status: string;
  checkAgainLabel: string;
  onCheckAgain?: () => void;
  checkingAgain?: boolean;
  /** Draws skeleton rows while the first check runs. */
  loading?: boolean;
  loadingLabel?: string;
  /** Skeleton row count while loading. */
  loadingRows?: number;
  /** Drops the page frame when the screen is the wizard's first step. */
  embedded?: boolean;
}

function Mark({ tone, word }: { tone: ReadyTone; word: string }) {
  let glyph: ReactNode;
  if (tone === 'done') glyph = <Icon name="check" size={20} />;
  else if (tone === 'action') glyph = <Icon name="alert" size={20} />;
  else if (tone === 'failed') glyph = <Icon name="close" size={20} />;
  else if (tone === 'checking' || tone === 'signing-in') glyph = <SpinnerGlyph />;
  else glyph = null;
  return (
    <span role="img" aria-label={word} className={cx('ds-ready__mark', `ds-ready__mark--${tone}`)}>
      {glyph}
    </span>
  );
}

/**
 * The checklist of what the app needs before the first reply. Shown full window, or as the wizard's first screen.
 * One filled button per view: the first action of the first row that needs you; with none, "Check again" is primary.
 */
export function GetReadyScreen({
  title,
  subtitle,
  rows,
  status,
  checkAgainLabel,
  onCheckAgain,
  checkingAgain = false,
  loading = false,
  loadingLabel = '',
  loadingRows = 4,
  embedded = false,
}: GetReadyScreenProps) {
  const headingId = useId();
  const primaryRow = rows.find((row) => row.actions?.length && (row.tone === 'action' || row.tone === 'failed'));
  const primaryId = primaryRow?.actions?.[0]?.id;
  return (
    <section aria-labelledby={headingId} className={cx('ds-ready', embedded && 'ds-ready--embedded')}>
      <h1 id={headingId} className="ds-ready__title" tabIndex={-1}>
        {title}
      </h1>
      <p className="ds-ready__subtitle">{subtitle}</p>
      {loading ? (
        <LoadingView layout="rows" label={loadingLabel} count={loadingRows} />
      ) : (
        <ul className="ds-ready__list">
          {rows.map((row) => (
            <li key={row.id} className="ds-ready__row">
              <Mark tone={row.tone} word={row.stateWord} />
              <div className="ds-ready__body">
                <p className="ds-ready__purpose">{row.purpose}</p>
                {row.text ? <p className="ds-ready__text">{row.text}</p> : null}
                {row.hints?.map((hint) => (
                  <p key={hint} className="ds-ready__hint">
                    {hint}
                  </p>
                ))}
                {row.command ? <CommandBox {...row.command} /> : null}
                {row.actions?.length || row.link ? (
                  <div className="ds-ready__actions">
                    {row.actions?.map((action) => (
                      <Button
                        key={action.id}
                        size="sm"
                        variant={action.id === primaryId ? 'primary' : action.ghost ? 'ghost' : 'quiet'}
                        loading={action.loading}
                        onClick={action.onClick}
                      >
                        {action.loading && action.loadingLabel ? action.loadingLabel : action.label}
                      </Button>
                    ))}
                    {row.link ? (
                      <Link href={row.link.href} external>
                        {row.link.label}
                      </Link>
                    ) : null}
                  </div>
                ) : null}
                {row.children}
                <p className="ds-ready__state">{row.stateWord}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <footer className="ds-ready__footer">
        <span role="status" className="ds-ready__status">
          {loading ? '' : status}
        </span>
        <Button variant={primaryId ? 'quiet' : 'primary'} loading={checkingAgain} onClick={onCheckAgain}>
          {checkAgainLabel}
        </Button>
      </footer>
    </section>
  );
}

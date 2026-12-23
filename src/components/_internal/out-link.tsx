import { Icon } from '../Icon/Icon';
import { Link, LinkButton } from '../Link/Link';
import './out-link.css';

export interface OutLinkData {
  label: string;
  /** Opens outside the app: an anchor with the "external" mark. Without it `onClick` makes a link-styled button. */
  href?: string;
  onClick?: () => void;
  /** A longer accessible name. Keep the visible word at its start. */
  accessibleName?: string;
}

/** One link of a run or a line: outside the app (`href`) with a spoken hint, or inside it (`onClick`). */
export function OutLink({ label, href, onClick, accessibleName, externalHint }: OutLinkData & { externalHint?: string }) {
  if (href === undefined) {
    return (
      <LinkButton className="ds-out-link" aria-label={accessibleName} onClick={onClick}>
        {label}
      </LinkButton>
    );
  }
  return (
    <Link className="ds-out-link" href={href} external aria-label={accessibleName && externalHint ? `${accessibleName} (${externalHint})` : accessibleName} onClick={onClick}>
      {label}
      <Icon name="external-link" size={12} />
      {externalHint ? <>{' '}<span className="ds-visually-hidden">({externalHint})</span></> : null}
    </Link>
  );
}

import { useEffect, useState } from 'react';

/**
 * For a control that stays focusable while it cannot act (`aria-disabled`): pressing it says why. `announce` puts the
 * reason in a polite live region; `region` must be rendered from the start, so the change is read.
 */
export function useReasonAnnouncer(reason: string | undefined) {
  const [said, setSaid] = useState('');
  useEffect(() => setSaid(''), [reason]);
  return {
    // A second press changes the text by one no-break space, so it is read again.
    announce: () => setSaid((last) => (last === reason ? `${reason}\u00a0` : (reason ?? ''))),
    region: reason ? (
      <span role="status" className="ds-visually-hidden">
        {said}
      </span>
    ) : null,
  };
}

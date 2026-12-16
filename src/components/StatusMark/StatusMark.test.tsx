import { render, screen } from '@testing-library/react';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';
import { expectNoA11yViolations } from '../_internal/axe';

const tones: StatusTone[] = ['done', 'working', 'waiting', 'action', 'failed', 'fine', 'syncing'];

describe('StatusMark', () => {
  it.each(tones)('says %s in text and hides the mark', (tone) => {
    const { container } = render(<StatusMark tone={tone}>Some status</StatusMark>);
    expect(container.firstElementChild).toHaveClass(`ds-status-mark--${tone}`);
    expect(screen.getByText('Some status')).toBeInTheDocument();
    expect(container.querySelector('.ds-status-mark__mark')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws a check for done and fine, an alert for action and failed', () => {
    const marks = (tone: StatusTone) => {
      const { container, unmount } = render(<StatusMark tone={tone}>Label</StatusMark>);
      const path = container.querySelector('svg')?.innerHTML ?? '';
      unmount();
      return path;
    };
    expect(marks('done')).toBe(marks('fine'));
    expect(marks('action')).toBe(marks('failed'));
    expect(marks('done')).not.toBe(marks('action'));
  });

  it('draws no icon for working and waiting (a dot or ring is drawn by CSS) and the spinner for syncing', () => {
    const { container, rerender } = render(<StatusMark tone="working">Working</StatusMark>);
    expect(container.querySelector('svg')).toBeNull();
    rerender(<StatusMark tone="waiting">Waiting</StatusMark>);
    expect(container.querySelector('svg')).toBeNull();
    rerender(<StatusMark tone="syncing">Syncing</StatusMark>);
    expect(container.querySelector('svg.ds-spinner')).not.toBeNull();
  });

  it('can announce its label politely', () => {
    const { rerender } = render(<StatusMark tone="fine">Synced</StatusMark>);
    expect(screen.queryByRole('status')).toBeNull();
    rerender(
      <StatusMark tone="fine" announce>
        Synced
      </StatusMark>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Synced');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        {tones.map((t) => (
          <StatusMark key={t} tone={t}>
            Status {t}
          </StatusMark>
        ))}
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import { StatusMark } from './StatusMark';
import type { StatusTone } from './StatusMark';
import { expectNoA11yViolations } from '../_internal/axe';

const tones: StatusTone[] = ['success', 'warning', 'danger', 'info', 'neutral', 'working'];

describe('StatusMark', () => {
  it.each(tones)('says %s in text and hides the mark', (tone) => {
    const { container } = render(<StatusMark tone={tone}>Some status</StatusMark>);
    expect(screen.getByText('Some status')).toHaveClass(`ds-status-mark--${tone}`);
    expect(container.querySelector('.ds-status-mark__mark')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws an icon for the status tones and none for neutral and working', () => {
    const { container, rerender } = render(<StatusMark tone="danger">Failed</StatusMark>);
    expect(container.querySelector('svg')).not.toBeNull();
    rerender(<StatusMark tone="working">Working</StatusMark>);
    expect(container.querySelector('svg')).toBeNull();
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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsageChip } from './UsageChip';

const base = { unknownText: 'Usage unknown', label: 'Plan usage: Session 62%, 2 h 5 min' };

describe('UsageChip', () => {
  it('is one button named for the summary, with one chip per window', () => {
    render(
      <UsageChip
        {...base}
        windows={[
          { id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 },
          { id: 'w', text: 'Week 85%, 3 d', percent: 85 },
          { id: 'o', text: 'Opus 100%, 1 h', percent: 100 },
        ]}
      />,
    );
    const button = screen.getByRole('button', { name: base.label });
    expect(button).toHaveTextContent('Session 62%, 2 h 5 min');
    expect(screen.getByText('Session 62%, 2 h 5 min').parentElement).toHaveClass('ds-usage-chip__chip--normal');
    expect(screen.getByText('Week 85%, 3 d').parentElement).toHaveClass('ds-usage-chip__chip--warning');
    expect(screen.getByText('Opus 100%, 1 h').parentElement).toHaveClass('ds-usage-chip__chip--full');
  });

  it('draws the unknown chip when there is no window', () => {
    render(<UsageChip {...base} windows={[]} />);
    expect(screen.getByText('Usage unknown')).toBeInTheDocument();
  });

  it('lets an explicit tone win over the percent', () => {
    render(<UsageChip {...base} windows={[{ id: 's', text: 'Session 10%', percent: 10, tone: 'warning' }]} />);
    expect(screen.getByText('Session 10%').parentElement).toHaveClass('ds-usage-chip__chip--warning');
  });

  it('dims the chip only when stale', () => {
    const { rerender } = render(<UsageChip windows={[{ id: 's', text: 'Session 62%' }]} unknownText="Usage unknown" label="Plan usage" />);
    expect(screen.getByRole('button', { name: 'Plan usage' })).not.toHaveClass('is-stale');
    rerender(<UsageChip stale windows={[{ id: 's', text: 'Session 62%' }]} unknownText="Usage unknown" label="Plan usage" />);
    expect(screen.getByRole('button', { name: 'Plan usage' })).toHaveClass('is-stale');
  });

  it('sets aria-busy while it reads and calls onClick', async () => {
    const onClick = vi.fn();
    render(<UsageChip {...base} windows={[]} busy onClick={onClick} />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows the rich tooltip on focus', async () => {
    render(<UsageChip {...base} windows={[]} tooltip="Plan usage shows after the next reply." />);
    await userEvent.tab();
    expect(await screen.findByRole('tooltip', { hidden: true })).toHaveTextContent('Plan usage shows');
  });
});

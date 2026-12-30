import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { SegmentedControl } from './SegmentedControl';

const options = [{ value: 'urgency', label: 'Urgency' }, { value: 'stream', label: 'Stream' }] as const;

describe('SegmentedControl', () => {
  it('is a named group with the current choice pressed', async () => {
    const { container } = render(<SegmentedControl label="Group by" options={options} value="urgency" onValueChange={() => undefined} />);
    expect(screen.getByRole('group', { name: 'Group by' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Urgency' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Stream' })).toHaveAttribute('aria-pressed', 'false');
    await expectNoA11yViolations(container);
  });

  it('calls with another choice only, by pointer and by keyboard', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<SegmentedControl label="Group by" options={options} value="urgency" onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: 'Urgency' }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('stream');
  });
});

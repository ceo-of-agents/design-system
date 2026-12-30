import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chip, FileChip, FilterChip } from './Chip';
import { expectNoA11yViolations } from '../_internal/axe';
import { TagChip } from '../_internal/tag-chip';

describe('Chip', () => {
  it('shows its text with the tone class', () => {
    render(<Chip tone="warning">Due today</Chip>);
    expect(screen.getByText('Due today')).toHaveClass('ds-chip', 'ds-chip--warning');
  });
});

describe('TagChip', () => {
  it('has no color and no button while it is still', () => {
    render(<TagChip color="blue">Scheduled</TagChip>);
    expect(screen.getByText('Scheduled').className).toBe('ds-chip ds-chip--neutral');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('is a button with its stream color, or a neutral outline, that calls onClick', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <>
        <TagChip color="navy" label="Open stream: Hiring" onClick={onClick}>Hiring</TagChip>
        <TagChip label="Open stream: Office move" onClick={onClick}>Office move</TagChip>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Open stream: Hiring' })).toHaveClass('ds-chip--stream-navy');
    expect(screen.getByRole('button', { name: 'Open stream: Office move' })).toHaveClass('ds-chip--outline');
    await user.tab();
    await user.keyboard('{Enter} ');
    expect(onClick).toHaveBeenCalledTimes(2);
    await expectNoA11yViolations(container);
  });
});

describe('FileChip', () => {
  it('is a group named by the file and removes with the button', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<FileChip name="report.pdf" removeLabel="Remove report.pdf" onRemove={onRemove} />);
    expect(screen.getByRole('group', { name: 'report.pdf' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('removes with Backspace and Delete while the chip is focused', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<FileChip name="report.pdf" removeLabel="Remove report.pdf" onRemove={onRemove} />);
    await user.tab();
    expect(screen.getByRole('group')).toHaveFocus();
    await user.keyboard('{Backspace}');
    await user.keyboard('{Delete}');
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it('is not focusable and has no remove button without onRemove', () => {
    render(<FileChip name="report.pdf" />);
    expect(screen.getByRole('group')).not.toHaveAttribute('tabindex');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('FilterChip', () => {
  function Demo() {
    const [on, setOn] = useState(false);
    return (
      <FilterChip pressed={on} onPressedChange={setOn}>
        Unread
      </FilterChip>
    );
  }

  it('toggles aria-pressed and adds a check mark when on', async () => {
    const user = userEvent.setup();
    const { container } = render(<Demo />);
    const chip = screen.getByRole('button', { name: 'Unread' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('svg')).toBeNull();
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('svg')).not.toBeNull();
    await user.keyboard('{Enter}');
    expect(chip).toHaveAttribute('aria-pressed', 'false');
  });

  it('ignores clicks when disabled', async () => {
    const onPressedChange = vi.fn();
    const user = userEvent.setup();
    render(
      <FilterChip pressed={false} disabled onPressedChange={onPressedChange}>
        Unread
      </FilterChip>,
    );
    await user.click(screen.getByRole('button'));
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Chip>Design</Chip>
        <FileChip name="report.pdf" removeLabel="Remove report.pdf" onRemove={() => {}} />
        <FilterChip pressed>Unread</FilterChip>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

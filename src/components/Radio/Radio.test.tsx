import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Radio, RadioGroup } from './Radio';
import { expectNoA11yViolations } from '../_internal/axe';

const group = (props: Partial<React.ComponentProps<typeof RadioGroup>> = {}) => (
  <RadioGroup name="frequency" aria-label="Frequency" {...props}>
    <Radio value="daily" label="Daily" />
    <Radio value="weekly" label="Weekly" />
    <Radio value="never" label="Never" />
  </RadioGroup>
);

describe('RadioGroup', () => {
  it('exposes a named radiogroup of radios sharing one name', () => {
    render(group({ defaultValue: 'weekly' }));
    expect(screen.getByRole('radiogroup', { name: 'Frequency' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    for (const r of radios) expect(r).toHaveAttribute('name', 'frequency');
    expect(screen.getByRole('radio', { name: 'Weekly' })).toBeChecked();
  });

  it('selects on click and reports the value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(group({ onValueChange }));
    await user.click(screen.getByRole('radio', { name: 'Never' }));
    expect(screen.getByRole('radio', { name: 'Never' })).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('never');
  });

  it('moves and selects with the arrow keys', async () => {
    const user = userEvent.setup();
    render(group({ defaultValue: 'daily' }));
    screen.getByRole('radio', { name: 'Daily' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Weekly' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Weekly' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: 'Never' })).toBeChecked();
  });

  it('is controlled by value', async () => {
    const user = userEvent.setup();
    render(group({ value: 'daily' }));
    await user.click(screen.getByRole('radio', { name: 'Never' }));
    expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();
  });

  it('disabled group or radio cannot be selected', async () => {
    const user = userEvent.setup();
    render(group({ disabled: true, defaultValue: 'daily' }));
    await user.click(screen.getByRole('radio', { name: 'Never' }));
    expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();
    for (const r of screen.getAllByRole('radio')) expect(r).toBeDisabled();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(group({ defaultValue: 'daily' }));
    await expectNoA11yViolations(container);
  });
});

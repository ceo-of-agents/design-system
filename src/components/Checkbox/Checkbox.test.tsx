import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './Checkbox';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Checkbox', () => {
  it('is a checkbox named by its label and toggles with click and Space', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox label="Notify me" onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Notify me' });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
    box.focus();
    await user.keyboard(' ');
    expect(box).not.toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('takes children as the label', () => {
    render(<Checkbox>Notify me</Checkbox>);
    expect(screen.getByRole('checkbox', { name: 'Notify me' })).toBeInTheDocument();
  });

  it('mixed sets the indeterminate property, not aria-checked', () => {
    render(<Checkbox label="Notify me" indeterminate />);
    const box = screen.getByRole('checkbox') as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box).not.toHaveAttribute('aria-checked');
    expect(box).toBePartiallyChecked();
  });

  it('leaves mixed when indeterminate turns off', () => {
    const { rerender } = render(<Checkbox label="Notify me" indeterminate />);
    rerender(<Checkbox label="Notify me" />);
    const box = screen.getByRole('checkbox') as HTMLInputElement;
    expect(box.indeterminate).toBe(false);
    expect(box).not.toHaveAttribute('aria-checked');
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Notify me" disabled />);
    await user.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Checkbox label="Notify me" hint="One email a week." />);
    await expectNoA11yViolations(container);
  });
});

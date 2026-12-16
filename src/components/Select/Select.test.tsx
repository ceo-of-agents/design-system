import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './Select';
import { expectNoA11yViolations } from '../_internal/axe';

const options = [
  <option key="a" value="a">First option</option>,
  <option key="b" value="b">Second option</option>,
];

describe('Select', () => {
  it('is a native combobox named by aria-label and changes value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select aria-label="Sort order" onChange={onChange}>{options}</Select>);
    const select = screen.getByRole('combobox', { name: 'Sort order' });
    expect(select.tagName).toBe('SELECT');
    await user.selectOptions(select, 'b');
    expect(select).toHaveValue('b');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('puts className on the wrapper and the variant as a class', () => {
    const { container } = render(<Select aria-label="Sort order" variant="quiet" className="x">{options}</Select>);
    expect(container.firstElementChild).toHaveClass('ds-select', 'ds-select--quiet', 'x');
  });

  it('invalid sets aria-invalid', () => {
    render(<Select aria-label="Sort order" invalid aria-describedby="why">{options}</Select>);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-describedby', 'why');
  });

  it('quiet uses the 12 px chevron and setting width is a class', () => {
    const { container } = render(
      <Select aria-label="Model" variant="quiet" width="setting">
        {options}
      </Select>,
    );
    expect(container.querySelector('.ds-select__chevron')).toHaveClass('ds-glyph--12');
    expect(container.querySelector('.ds-select')).toHaveClass('ds-select--setting');
  });

  it('disabled blocks changing', async () => {
    const user = userEvent.setup();
    render(<Select aria-label="Sort order" disabled>{options}</Select>);
    await user.selectOptions(screen.getByRole('combobox'), 'b').catch(() => undefined);
    expect(screen.getByRole('combobox')).toHaveValue('a');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Select aria-label="Sort order">{options}</Select>);
    await expectNoA11yViolations(container);
  });
});

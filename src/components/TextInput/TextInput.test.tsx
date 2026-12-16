import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextInput } from './TextInput';
import { expectNoA11yViolations } from '../_internal/axe';

describe('TextInput', () => {
  it('is a textbox named by aria-label and takes typing', async () => {
    const user = userEvent.setup();
    render(<TextInput aria-label="Email" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    await user.type(input, 'a@b.c');
    expect(input).toHaveValue('a@b.c');
  });

  it('invalid sets aria-invalid and keeps aria-describedby', () => {
    render(<TextInput aria-label="Email" invalid aria-describedby="why" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'why');
  });

  it('has no aria-invalid by default', () => {
    render(<TextInput aria-label="Email" />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });

  it('disabled blocks typing', async () => {
    const user = userEvent.setup();
    render(<TextInput aria-label="Email" disabled />);
    await user.type(screen.getByRole('textbox'), 'x');
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  describe('search', () => {
    it('is type="search" and shows a clear button only with text', async () => {
      const user = userEvent.setup();
      render(<TextInput variant="search" aria-label="Search" clearLabel="Clear search" />);
      const input = screen.getByRole('searchbox', { name: 'Search' });
      expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
      await user.type(input, 'abc');
      expect(screen.getByRole('button', { name: 'Clear search' })).toBeVisible();
    });

    it('clears an uncontrolled field, calls onClear and returns focus', async () => {
      const user = userEvent.setup();
      const onClear = vi.fn();
      render(<TextInput variant="search" aria-label="Search" clearLabel="Clear search" defaultValue="abc" onClear={onClear} />);
      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      const input = screen.getByRole('searchbox');
      expect(input).toHaveValue('');
      expect(input).toHaveFocus();
      expect(onClear).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    });

    it('clears a controlled field through onChange', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [v, setV] = useState('abc');
        return <TextInput variant="search" aria-label="Search" clearLabel="Clear search" value={v} onChange={(e) => setV(e.target.value)} />;
      }
      render(<Controlled />);
      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(screen.getByRole('searchbox')).toHaveValue('');
    });

    it('shows no clear button without clearLabel', () => {
      render(<TextInput variant="search" aria-label="Search" defaultValue="abc" />);
      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<TextInput variant="search" aria-label="Search" clearLabel="Clear search" defaultValue="abc" />);
    await expectNoA11yViolations(container);
  });
});

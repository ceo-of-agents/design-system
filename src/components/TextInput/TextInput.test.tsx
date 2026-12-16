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

  it('code variant is a mono textbox', () => {
    render(<TextInput variant="code" aria-label="Permission rule" />);
    expect(screen.getByRole('textbox', { name: 'Permission rule' })).toHaveClass('ds-input--code');
  });

  describe('search', () => {
    it('is type="search", named by its label, with no clear button', async () => {
      const user = userEvent.setup();
      render(<TextInput variant="search" aria-label="Search files" placeholder="Search files" />);
      const input = screen.getByRole('searchbox', { name: 'Search files' });
      await user.type(input, 'abc');
      expect(input).toHaveValue('abc');
      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<TextInput variant="search" aria-label="Search files" defaultValue="abc" />);
    await expectNoA11yViolations(container);
  });
});

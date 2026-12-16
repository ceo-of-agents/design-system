import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Textarea } from './Textarea';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Textarea', () => {
  it('is a textbox that takes typing, including new lines', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Message" />);
    const area = screen.getByRole('textbox', { name: 'Message' });
    await user.type(area, 'a{Enter}b');
    expect(area).toHaveValue('a\nb');
  });

  it('invalid sets aria-invalid', () => {
    render(<Textarea aria-label="Message" invalid aria-describedby="why" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'why');
  });

  it('autosize adds the autosize class and sets a height', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Message" autosize />);
    const area = screen.getByRole('textbox');
    expect(area).toHaveClass('ds-textarea--autosize');
    await user.type(area, 'x');
    expect(area.style.height).not.toBe('');
  });

  it('composer variant autosizes by default and carries its own class', () => {
    render(<Textarea aria-label="Message" variant="composer" />);
    expect(screen.getByRole('textbox')).toHaveClass('ds-textarea--composer', 'ds-textarea--autosize');
  });

  it('disabled blocks typing', async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Message" disabled />);
    await user.type(screen.getByRole('textbox'), 'x');
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Textarea aria-label="Message" />);
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { OptionGroup, OptionRow } from './OptionRow';
import { expectNoA11yViolations } from '../_internal/axe';

function Single({ keys = false }: { keys?: boolean }) {
  const [value, setValue] = useState<string | undefined>();
  const [other, setOther] = useState('');
  return (
    <>
      <OptionGroup aria-label="Pick one" value={value} onValueChange={setValue} verticalKeysOnly={keys}>
        <OptionRow value="a" label="Keep the draft" description="Nothing is sent." recommended="Recommended" />
        <OptionRow value="b" label="Send it now" />
        <OptionRow value="c" label="Archive it" disabled />
        <OptionRow
          value="other"
          label="Other"
          otherInput={{ 'aria-label': 'Your answer', value: other, onChange: (e) => setOther(e.target.value) }}
        />
      </OptionGroup>
      <button type="button">After</button>
    </>
  );
}

describe('OptionRow, single choice', () => {
  it('is a radiogroup of role=radio rows with aria-checked', () => {
    render(<Single />);
    expect(screen.getByRole('radiogroup', { name: 'Pick one' })).toBeInTheDocument();
    const rows = screen.getAllByRole('radio');
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
  });

  it('puts "Recommended" in the accessible name and the description in the description', () => {
    render(<Single />);
    const row = screen.getByRole('radio', { name: 'Keep the draft Recommended' });
    expect(row).toHaveAccessibleDescription('Nothing is sent.');
    expect(screen.getByText('Recommended')).toHaveClass('ds-chip', 'ds-chip--outline');
  });

  it('roving tabindex: with nothing selected the first enabled row is the one stop', () => {
    render(<Single />);
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
  });

  it('arrows move and select, skip disabled rows and wrap; Tab leaves the group once', async () => {
    const user = userEvent.setup();
    render(<Single />);
    await user.tab();
    expect(screen.getByRole('radio', { name: /Keep the draft/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Send it now' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Send it now' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1', '-1']);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Other' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /Keep the draft/ })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: 'Other' })).toHaveFocus();
    // The Other row, once selected, shows its input; Tab goes there, then out of the group.
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('Space selects the focused row', async () => {
    const user = userEvent.setup();
    render(<Single />);
    screen.getByRole('radio', { name: 'Send it now' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('radio', { name: 'Send it now' })).toHaveAttribute('aria-checked', 'true');
  });

  it('in the focus view only Up and Down move', async () => {
    const user = userEvent.setup();
    render(<Single keys />);
    screen.getByRole('radio', { name: /Keep the draft/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /Keep the draft/ })).toHaveFocus();
    expect(screen.getByRole('radio', { name: /Keep the draft/ })).toHaveAttribute('aria-checked', 'false');
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Send it now' })).toHaveFocus();
  });

  it('"Other" shows a small Text input only while it is selected', async () => {
    const user = userEvent.setup();
    const { container } = render(<Single />);
    expect(screen.queryByRole('textbox')).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Other' }));
    const input = screen.getByRole('textbox', { name: 'Your answer' });
    expect(input).toHaveClass('ds-input--sm');
    await user.type(input, 'Later');
    expect(input).toHaveValue('Later');
    await user.click(screen.getByRole('radio', { name: 'Send it now' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(container.querySelector('.ds-option__other')).toBeNull();
  });

  it('a disabled row cannot be selected', async () => {
    const user = userEvent.setup();
    render(<Single />);
    await user.click(screen.getByRole('radio', { name: 'Archive it' }));
    expect(screen.getByRole('radio', { name: 'Archive it' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('radio', { name: 'Archive it' })).toBeDisabled();
  });

  it('marks the selected row with a class; the mark is a Radio dot or a letter', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <OptionGroup aria-label="Decide" defaultValue="a">
        <OptionRow value="a" label="Ship it" letter="A" />
        <OptionRow value="b" label="Wait" letter="B" />
        <OptionRow value="c" label="Ask" />
      </OptionGroup>,
    );
    expect(container.querySelectorAll('.ds-option__letter')).toHaveLength(2);
    expect(container.querySelector('.ds-radio__dot')).not.toBeNull();
    expect(screen.getByRole('radio', { name: 'Ship it' })).toHaveClass('is-selected');
    await user.click(screen.getByRole('radio', { name: 'Ask' }));
    expect(screen.getByRole('radio', { name: 'Ship it' })).not.toHaveClass('is-selected');
    expect(container.querySelector('.ds-radio.is-on')).not.toBeNull();
  });
});

describe('OptionRow, multiple choice', () => {
  function Multi() {
    return (
      <OptionGroup mode="multiple" aria-label="Pick one or more" defaultValues={['b']}>
        <OptionRow value="a" label="Logs" />
        <OptionRow value="b" label="Metrics" />
        <OptionRow value="c" label="Traces" disabled />
      </OptionGroup>
    );
  }

  it('is a group of role=checkbox rows, each a tab stop, and Space toggles', async () => {
    const user = userEvent.setup();
    const { container } = render(<Multi />);
    expect(screen.getByRole('group', { name: 'Pick one or more' })).toBeInTheDocument();
    const rows = screen.getAllByRole('checkbox');
    expect(rows.map((r) => r.getAttribute('tabindex'))).toEqual(['0', '0', '0']);
    expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(container.querySelector('.ds-checkbox__box')).not.toBeNull();
    await user.tab();
    expect(rows[0]).toHaveFocus();
    await user.keyboard(' ');
    expect(rows[0]).toHaveAttribute('aria-checked', 'true');
    await user.keyboard(' ');
    expect(rows[0]).toHaveAttribute('aria-checked', 'false');
    await user.tab();
    expect(rows[1]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(rows[1]).toHaveFocus();
  });

  it('reports every selected value', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn();
    render(
      <OptionGroup mode="multiple" aria-label="Pick one or more" onValuesChange={onValuesChange}>
        <OptionRow value="a" label="Logs" />
        <OptionRow value="b" label="Metrics" />
      </OptionGroup>,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Logs' }));
    await user.click(screen.getByRole('checkbox', { name: 'Metrics' }));
    expect(onValuesChange).toHaveBeenLastCalledWith(['a', 'b']);
  });

  it('throws outside a group', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<OptionRow value="a" label="A" />)).toThrow('OptionRow must be used inside OptionGroup');
    spy.mockRestore();
  });
});

describe('OptionRow accessibility', () => {
  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Single />
        <OptionGroup mode="multiple" aria-label="Pick one or more" defaultValues={['a']}>
          <OptionRow value="a" label="Logs" letter="A" description="Adds the log." />
          <OptionRow value="b" label="Metrics" disabled />
        </OptionGroup>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('OptionRow plain', () => {
  it('is a described button with no mark, outside a group, and a normal tab stop', async () => {
    const onClick = vi.fn();
    const { container } = render(<OptionRow plain label="Every Friday, a summary" description="It only reports to you" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Every Friday, a summary' });
    expect(button).toHaveAccessibleDescription('It only reports to you');
    expect(button).not.toHaveAttribute('aria-checked');
    expect(button).not.toHaveAttribute('tabindex');
    expect(button).not.toHaveAttribute('plain');
    expect(container.querySelector('.ds-option__mark')).toBeNull();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsGroup, SettingsRow } from './SettingsRow';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Select } from '../Select/Select';
import { Switch } from '../Switch/Switch';
import { expectNoA11yViolations } from '../_internal/axe';

describe('SettingsRow', () => {
  it('names a select by the label and describes it by the note', () => {
    render(
      <SettingsRow label="Language" note="Applies to new chats.">
        {(c) => (
          <Select width="setting" {...c}>
            <option>English</option>
          </Select>
        )}
      </SettingsRow>,
    );
    const select = screen.getByRole('combobox', { name: 'Language' });
    expect(select).toHaveAccessibleDescription('Applies to new chats.');
  });

  it('labels a switch and a checkbox without any visible text of their own, and they still toggle', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SettingsRow label="Show tips in the side panel">{(c) => <Switch {...c} />}</SettingsRow>
        <SettingsRow label="Open links in the browser">{(c) => <Checkbox {...c} />}</SettingsRow>
      </>,
    );
    const toggle = screen.getByRole('switch', { name: 'Show tips in the side panel' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    const box = screen.getByRole('checkbox', { name: 'Open links in the browser' });
    await user.click(box);
    expect(box).toBeChecked();
  });

  it('takes a button group on the right edge', () => {
    const { container } = render(
      <SettingsRow label="Org icon">
        <Button variant="ghost">Remove</Button>
        <Button>Choose image</Button>
      </SettingsRow>,
    );
    const controls = container.querySelector('.ds-setting__controls') as HTMLElement;
    expect(controls.querySelectorAll('button')).toHaveLength(2);
  });

  it('shows a read-only value and no control', () => {
    const { container } = render(<SettingsRow label="Version" value="1.4.2" />);
    expect(container.querySelector('.ds-setting__value')).toHaveTextContent('1.4.2');
    expect(container.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('stacked: a radio group under the label, named by it', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SettingsRow label="Permission mode" note="Applies to new chats." layout="stacked">
        {(c) => (
          <RadioGroup name="mode" defaultValue="ask" {...c}>
            <Radio value="ask" label="Ask first" />
            <Radio value="auto" label="Auto" />
          </RadioGroup>
        )}
      </SettingsRow>,
    );
    expect(container.firstElementChild).toHaveClass('ds-setting--stacked');
    const group = screen.getByRole('radiogroup', { name: 'Permission mode' });
    expect(group).toHaveAccessibleDescription('Applies to new chats.');
    await user.click(screen.getByRole('radio', { name: 'Auto' }));
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
  });

  it('pending: aria-busy, a spinner, the control is aria-disabled and not inert, and the row stays in the layout', () => {
    const { container, rerender } = render(
      <SettingsRow label="Language" pending>
        {(c) => (
          <Select {...c}>
            <option>English</option>
          </Select>
        )}
      </SettingsRow>,
    );
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveAttribute('aria-busy', 'true');
    expect(row).toHaveClass('is-pending');
    expect(row.querySelector('.ds-spinner')).not.toBeNull();
    expect(row.querySelector('.ds-setting__controls')).not.toHaveAttribute('inert');
    expect(row.querySelector('select')).toHaveAttribute('aria-disabled', 'true');
    rerender(
      <SettingsRow label="Language">
        {(c) => (
          <Select {...c}>
            <option>English</option>
          </Select>
        )}
      </SettingsRow>,
    );
    expect(row).not.toHaveAttribute('aria-busy');
    expect(row.querySelector('select')).not.toHaveAttribute('aria-disabled');
    expect(row.querySelector('.ds-spinner')).toBeNull();
  });

  it('pending: focus stays on the control and activation is ignored', async () => {
    const onChange = vi.fn();
    render(
      <SettingsRow label="Show tips" pending>
        {(c) => <Switch {...c} onCheckedChange={onChange} />}
      </SettingsRow>,
    );
    const control = screen.getByRole('switch');
    control.focus();
    expect(control).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(control);
    expect(control).toHaveFocus();
    expect(control).toHaveAttribute('aria-disabled', 'true');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps a polite status region that announces the saved change', () => {
    const { rerender } = render(<SettingsRow label="Language" />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    rerender(<SettingsRow label="Language" status="Saved" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('Saved');
  });

  it('a disabled control stays disabled and the note says why', () => {
    render(
      <SettingsRow label="Language" note="Set by your organisation.">
        {(c) => (
          <Select {...c} disabled>
            <option>English</option>
          </Select>
        )}
      </SettingsRow>,
    );
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('combobox')).toHaveAccessibleDescription('Set by your organisation.');
  });

  it('SettingsGroup is a role=group named by its title, or by aria-label', () => {
    const { rerender } = render(
      <SettingsGroup title="Chats">
        <SettingsRow label="Language" value="English" />
      </SettingsGroup>,
    );
    expect(screen.getByRole('group', { name: 'Chats' })).toBeInTheDocument();
    rerender(
      <SettingsGroup aria-label="About">
        <SettingsRow label="Version" value="1.4.2" />
      </SettingsGroup>,
    );
    expect(screen.getByRole('group', { name: 'About' })).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <SettingsGroup title="Chats">
        <SettingsRow label="Language" note="Applies to new chats." status="Saved">
          {(c) => (
            <Select width="setting" {...c}>
              <option>English</option>
            </Select>
          )}
        </SettingsRow>
        <SettingsRow label="Show tips">{(c) => <Switch {...c} />}</SettingsRow>
        <SettingsRow label="Open links in the browser">{(c) => <Checkbox {...c} />}</SettingsRow>
        <SettingsRow label="Version" value="1.4.2" />
        <SettingsRow label="Mode" layout="stacked" pending>
          {(c) => (
            <RadioGroup name="m" {...c}>
              <Radio value="a" label="Ask first" />
            </RadioGroup>
          )}
        </SettingsRow>
      </SettingsGroup>,
    );
    await expectNoA11yViolations(container);
  });
});

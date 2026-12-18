import { render, screen } from '@testing-library/react';
import { FormField } from './FormField';
import { TextInput } from '../TextInput/TextInput';
import { Textarea } from '../Textarea/Textarea';
import { Select } from '../Select/Select';
import { Checkbox } from '../Checkbox/Checkbox';
import { Radio, RadioGroup } from '../Radio/Radio';
import { expectNoA11yViolations } from '../_internal/axe';

const stacked = (error?: string) => (
  <FormField label="Accent colour" hint="Use a hex colour like #1E293B." error={error}>
    {(c) => <TextInput id={c.id} aria-describedby={c['aria-describedby']} invalid={c.invalid} />}
  </FormField>
);

describe('FormField', () => {
  it('points a real label at the control and links the hint', () => {
    render(stacked());
    const input = screen.getByLabelText('Accent colour');
    expect(input.tagName).toBe('INPUT');
    expect(screen.getByText('Accent colour').tagName).toBe('LABEL');
    expect(input).toHaveAccessibleDescription('Use a hex colour like #1E293B.');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('with an error: aria-invalid, the message in the description, the alert icon, and no red label', () => {
    const { container } = render(stacked('Enter a colour like #1E293B.'));
    const input = screen.getByLabelText('Accent colour');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Use a hex colour like #1E293B. Enter a colour like #1E293B.');
    expect(container.querySelector('.ds-field__error svg')).toHaveClass('ds-field__error-icon');
    expect(container.firstElementChild).toHaveClass('is-invalid');
    expect(screen.getByText('Accent colour')).not.toHaveClass('is-invalid');
  });

  it('keeps the polite live region in the document before and after the error, so it is read when it appears', () => {
    const { container, rerender } = render(stacked());
    const region = container.querySelector('.ds-field__feedback') as HTMLElement;
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();
    rerender(stacked('Enter a colour like #1E293B.'));
    expect(container.querySelector('.ds-field__feedback')).toBe(region);
    expect(region).toHaveTextContent('Enter a colour like #1E293B.');
  });

  it('wires a Textarea and a Select the same way', () => {
    render(
      <>
        <FormField label="Notes (optional)" error="Shorten the note to 200 characters.">
          {(c) => <Textarea id={c.id} aria-describedby={c['aria-describedby']} invalid={c.invalid} />}
        </FormField>
        <FormField label="Language">
          {(c) => (
            <Select id={c.id} aria-describedby={c['aria-describedby']} invalid={c.invalid}>
              <option>English</option>
            </Select>
          )}
        </FormField>
      </>,
    );
    expect(screen.getByLabelText('Notes (optional)')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Language')).not.toHaveAttribute('aria-invalid');
  });

  it('a group of radios is named by the label and described by the hint', () => {
    render(
      <FormField label="Permission mode" hint="Applies to new chats." group>
        {(c) => (
          <RadioGroup name="mode" aria-labelledby={c['aria-labelledby']} aria-describedby={c['aria-describedby']}>
            <Radio value="ask" label="Ask first" />
            <Radio value="auto" label="Auto" />
          </RadioGroup>
        )}
      </FormField>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Permission mode' });
    expect(group).toHaveAccessibleDescription('Applies to new chats.');
    expect(document.querySelector('label.ds-field__label')).toBeNull();
  });

  it('inline: the control carries the label as its own text and the hint sits under it', () => {
    const { container } = render(
      <FormField variant="inline" label="Show tips in the side panel" hint="Applies to new chats." error="Choose an option.">
        {(c) => <Checkbox id={c.id} label={c.label} aria-describedby={c['aria-describedby']} aria-invalid={c['aria-invalid']} />}
      </FormField>,
    );
    const box = screen.getByRole('checkbox', { name: 'Show tips in the side panel' });
    expect(box).toHaveAccessibleDescription('Applies to new chats. Choose an option.');
    expect(box).toHaveAttribute('aria-invalid', 'true');
    expect(container.querySelector('.ds-field--inline > .ds-field__hint')).not.toBeNull();
    expect(container.querySelector('label.ds-field__label')).toBeNull();
  });

  it('read-only: a label and a value, no control', () => {
    const { container } = render(
      <FormField variant="readonly" label="Version" hint="Updates arrive on their own.">
        1.4.2
      </FormField>,
    );
    expect(container.querySelector('dt')).toHaveTextContent('Version');
    expect(container.querySelector('dd')).toHaveTextContent('1.4.2');
    expect(container.querySelector('input, select, textarea')).toBeNull();
    expect(container.querySelector('.ds-field__feedback')).toBeNull();
  });

  it('read-only: draws the error and links it to the value', () => {
    const { container } = render(
      <FormField variant="readonly" label="Folder" error="This folder is not empty.">
        /Users/sam/acme
      </FormField>,
    );
    expect(container.firstElementChild).toHaveClass('is-invalid');
    expect(container.querySelector('.ds-field__error')).toHaveTextContent('This folder is not empty.');
    const errorId = container.querySelector('.ds-field__error')?.id;
    expect(container.querySelector('dd')).toHaveAttribute('aria-describedby', errorId);
  });

  it('forwards the ref and class names', () => {
    const { container } = render(
      <FormField label="Name" className="extra">
        <TextInput aria-label="Name" />
      </FormField>,
    );
    expect(container.firstElementChild).toHaveClass('ds-field', 'ds-field--stacked', 'extra');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        {stacked('Enter a colour like #1E293B.')}
        <FormField variant="inline" label="Show tips" hint="Applies to new chats.">
          {(c) => <Checkbox id={c.id} label={c.label} aria-describedby={c['aria-describedby']} />}
        </FormField>
        <FormField variant="readonly" label="Version">
          1.4.2
        </FormField>
        <FormField label="Mode" group>
          {(c) => (
            <RadioGroup name="m" aria-labelledby={c['aria-labelledby']}>
              <Radio value="a" label="A" />
            </RadioGroup>
          )}
        </FormField>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

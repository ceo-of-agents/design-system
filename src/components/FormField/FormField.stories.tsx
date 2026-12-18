import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Checkbox } from '../Checkbox/Checkbox';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Select } from '../Select/Select';
import { TextInput } from '../TextInput/TextInput';
import { Textarea } from '../Textarea/Textarea';
import { FormField } from './FormField';

const meta: Meta<typeof FormField> = {
  title: 'Molecules/Form field',
  tags: ['autodocs'],
  component: FormField,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A label, one control, an optional hint and an optional error, in one column. The label is always a real label for the control (or names a group of checkboxes or radios), the hint and error are linked with `aria-describedby`, the control turns `aria-invalid` on error, and the error sits in a polite live region so it is read when it appears. The field never colours the label or itself red: the control carries the red border and the message carries the alert icon. Required is the default, so an optional field says "(optional)" in its label. Show an error on blur after the first edit and on submit, never while the first entry is still being typed.',
      },
    },
  },
  args: {
    label: 'Accent colour',
    hint: 'Use a hex colour like #1E293B.',
    error: '',
    variant: 'stacked',
    group: false,
  },
  argTypes: { variant: { control: 'inline-radio', options: ['stacked', 'inline', 'readonly'] } },
};
export default meta;
type Story = StoryObj<typeof FormField>;

export const Playground: Story = {
  render: (args) => (
    <div className="ds-kit-narrow">
      {args.variant === 'inline' ? (
        <FormField {...args}>{(c) => <Checkbox id={c.id} label={c.label} aria-describedby={c['aria-describedby']} aria-invalid={c['aria-invalid']} />}</FormField>
      ) : args.variant === 'readonly' ? (
        <FormField {...args}>#1E293B</FormField>
      ) : (
        <FormField {...args}>{(c) => <TextInput id={c.id} aria-describedby={c['aria-describedby']} invalid={c.invalid} />}</FormField>
      )}
    </div>
  ),
};

const states = ['default', 'focus', 'filled', 'error', 'disabled'] as const;
type State = (typeof states)[number];
const cell = { width: 'calc(var(--size-popover) - var(--space-24))' };
const errorText = 'Enter a colour like #1E293B.';

function Text({ state }: { state: State }) {
  return (
    <div style={cell}>
      <FormField label="Accent colour" hint="Use a hex colour like #1E293B." error={state === 'error' ? errorText : undefined}>
        {(c) => (
          <TextInput
            id={c.id}
            aria-describedby={c['aria-describedby']}
            invalid={c.invalid}
            className={state === 'focus' ? 'is-focus' : undefined}
            defaultValue={state === 'filled' || state === 'error' ? '1E293' : undefined}
            disabled={state === 'disabled'}
          />
        )}
      </FormField>
    </div>
  );
}

function Area({ state }: { state: State }) {
  return (
    <div style={cell}>
      <FormField label="Note (optional)" hint="Up to 200 characters." error={state === 'error' ? 'Shorten the note to 200 characters.' : undefined}>
        {(c) => (
          <Textarea
            id={c.id}
            rows={2}
            aria-describedby={c['aria-describedby']}
            invalid={c.invalid}
            className={state === 'focus' ? 'is-focus' : undefined}
            defaultValue={state === 'filled' ? 'Check the sync log first.' : undefined}
            disabled={state === 'disabled'}
          />
        )}
      </FormField>
    </div>
  );
}

function Pick({ state }: { state: State }) {
  return (
    <div style={cell}>
      <FormField label="Language" hint="Applies to new chats." error={state === 'error' ? 'Choose a language to continue.' : undefined}>
        {(c) => (
          <Select
            id={c.id}
            aria-describedby={c['aria-describedby']}
            invalid={c.invalid}
            className={state === 'focus' ? 'is-focus' : undefined}
            defaultValue={state === 'filled' ? 'en' : ''}
            disabled={state === 'disabled'}
          >
            <option value="">Choose a language</option>
            <option value="en">English</option>
            <option value="it">Italian</option>
          </Select>
        )}
      </FormField>
    </div>
  );
}

function Check({ state }: { state: State }) {
  return (
    <div style={cell}>
      <FormField
        variant="inline"
        label="Show tips in the side panel"
        hint="Applies to new chats."
        error={state === 'error' ? 'Agree to continue.' : undefined}
      >
        {(c) => (
          <Checkbox
            id={c.id}
            label={c.label}
            aria-describedby={c['aria-describedby']}
            aria-invalid={c['aria-invalid']}
            className={[state === 'focus' ? 'is-focus' : '', state === 'filled' ? 'is-on' : ''].join(' ').trim() || undefined}
            defaultChecked={state === 'filled'}
            disabled={state === 'disabled'}
          />
        )}
      </FormField>
    </div>
  );
}

function Choice({ state }: { state: State }) {
  return (
    <div style={cell}>
      <FormField group label="Permission mode" hint="Applies to new chats." error={state === 'error' ? 'Choose a mode.' : undefined}>
        {(c) => (
          <RadioGroup
            name={`mode-${state}`}
            aria-labelledby={c['aria-labelledby']}
            aria-describedby={c['aria-describedby']}
            defaultValue={state === 'filled' ? 'ask' : undefined}
            disabled={state === 'disabled'}
          >
            <Radio value="ask" label="Ask first" className={state === 'focus' ? 'is-focus' : undefined} />
            <Radio value="auto" label="Auto" />
          </RadioGroup>
        )}
      </FormField>
    </div>
  );
}

function Grid() {
  return (
    <div className="ds-kit-stack">
      <StateGrid
        states={['Text input', 'Textarea', 'Select'] as const}
        rows={states.map((state) => ({
          label: state,
          render: (kind: string) => (kind === 'Text input' ? <Text state={state} /> : kind === 'Textarea' ? <Area state={state} /> : <Pick state={state} />),
        }))}
      />
      <StateGrid
        states={['Inline checkbox', 'Radio group', 'Read-only value'] as const}
        rows={states.map((state) => ({
          label: state,
          render: (kind: string) =>
            kind === 'Inline checkbox' ? (
              <Check state={state} />
            ) : kind === 'Radio group' ? (
              <Choice state={state} />
            ) : state === 'default' ? (
              <div style={cell}>
                <FormField variant="readonly" label="Version" hint="Updates arrive on their own.">
                  1.4.2
                </FormField>
              </div>
            ) : (
              <span>n/a</span>
            ),
        }))}
      />
    </div>
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const ReadonlyWithError: Story = {
  render: () => (
    <FormField variant="readonly" label="Folder" error="This folder is not empty. Pick another one.">
      /Users/sam/acme
    </FormField>
  ),
};

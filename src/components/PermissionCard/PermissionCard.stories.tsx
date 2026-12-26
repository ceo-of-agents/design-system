import { useState } from 'react';
import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { PermissionCard } from './PermissionCard';
import type { PermissionCardChoice, PermissionCardSave } from './PermissionCard';

const parts = ['git add docs/guide.md ', '&& git commit -m "Update the guide" ', '&& git push origin main'];
const scope = 'Applies to every chat of this org on this computer. You can remove it in Settings, Permissions.';
const onceOnly = 'You can only allow this once. The app does not save a permission for requests like this one.';
const widerStart = 'Wider than this request: anything can come after these words.';

const edit: NonNullable<PermissionCardSave['edit']> = {
  label: 'Edit',
  ariaLabel: 'Edit the command to allow',
  kindLabel: 'What to allow',
  startLabel: 'Commands that start with',
  exactLabel: 'One exact command',
  fieldLabel: 'Command',
  initial: { kind: 'start', start: 'git add', exact: parts.join('') },
};

const save: PermissionCardSave = {
  sentence: 'Always allow commands that start with',
  code: 'git add',
  notes: [{ text: widerStart }, { text: 'It does not cover the rest of this command, so Claude Code may still ask.' }],
  scope,
  confirmLabel: 'Save and allow',
  cancelLabel: 'Cancel',
  edit,
};

const veryLong = [
  "cat > notes.md <<'EOF'",
  '# Weekly notes',
  '',
  '## Done this week',
  '- Wrote the first draft of the guide',
  '- Sorted the open questions by topic',
  '- Renamed two folders for clarity',
  '- Added a short glossary',
  '',
  '## Still open',
  '- Check the wording of the intro',
  '- Add one example to each section',
  '- Read it once more from the start',
  'EOF',
].join('\n');

/** Presses buttons by their text, one render apart, to show a later step. */
const press =
  (...labels: string[]) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    for (const label of labels) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      Array.from(canvasElement.querySelectorAll('button'))
        .find((button) => button.textContent === label)
        ?.click();
    }
  };

const meta: Meta<typeof PermissionCard> = {
  title: 'Organisms/PermissionCard',
  tags: ['autodocs'],
  component: PermissionCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The agent asks to run something. Step 1 shows the request whole, as a sentence and a code block. "Always allow" saves nothing: it opens step 2 in the same card, which says what would be saved. A command can be edited there. Only Allow (step 1) or the confirm button (step 2) is filled, while the card is the last item in the thread. Once resolved the card gives way to a system line. Every text is plain text.',
      },
    },
  },
  args: {
    title: 'Permission needed',
    summary: 'Run this command',
    code: { text: parts },
    scrollLabel: 'Long text: scroll to read all of it.',
    save,
    onceOnly,
    allowLabel: 'Allow',
    alwaysAllowLabel: 'Always allow',
    denyLabel: 'Deny',
    changeLabel: 'Change how this org asks for permission',
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof PermissionCard>;

/** The form with a check of its own, so an invalid text and its fix can be tried. */
function Editable(args: ComponentProps<typeof PermissionCard>) {
  const [choice, setChoice] = useState<PermissionCardChoice | null>(null);
  const initial = { kind: 'start' as const, start: 'gh *', exact: 'gh workflow run build.yml' };
  const error = choice?.text.includes('*') ? 'Remove the *. The choice above says whether more words can follow.' : undefined;
  return (
    <PermissionCard
      {...args}
      code={{ text: 'gh workflow run build.yml' }}
      save={{ ...save, code: 'gh workflow run', notes: [{ text: widerStart }], edit: { ...edit, initial, error, onChange: setChoice } }}
    />
  );
}

export const Default: Story = { name: 'One command in parts' };
export const StepTwo: Story = { name: 'Step 2: what is saved', play: press('Always allow') };
export const EditInvalid: Story = { name: 'Step 2: edit with an invalid text', render: (args) => <Editable {...args} />, play: press('Always allow', 'Edit') };

export const ConnectorWithWarning: Story = {
  name: 'Connector with a warning',
  args: {
    summary: (
      <>
        Use <code>send_message</code> from the connector <code>example-mail</code>
      </>
    ),
    code: { label: 'What it sends', text: JSON.stringify({ to: 'sam@example.com', subject: 'Weekly notes' }, null, 2) },
    save: {
      sentence: (
        <>
          Always allow this action of the connector <code>example-mail</code>
        </>
      ),
      code: 'send_message',
      notes: [{ text: 'Much wider than this request: it covers every use of this action, whatever it sends.', tone: 'warning' }],
      scope,
      confirmLabel: 'Save and allow',
      cancelLabel: 'Cancel',
    },
  },
  play: press('Always allow'),
};
export const VeryLongCommand: Story = { name: 'Very long command: scrolls, once only', args: { code: { text: veryLong }, save: undefined, alwaysAllowLabel: undefined } };
export const Setup: Story = {
  name: 'Setup: no settings link',
  args: {
    summary: 'Create this file, or replace what is in it',
    code: { text: 'company/vision.md' },
    save: undefined,
    alwaysAllowLabel: undefined,
    changeLabel: undefined,
    onceOnly: 'Permissions are not saved during setup.',
  },
};
export const Background: Story = { name: 'With lines under the block', args: { code: { text: 'gh workflow run build.yml' }, codeNotes: ['It keeps running in the background.'] } };
export const Narrow: Story = {
  name: 'Narrow chat (448)',
  decorators: [(Story) => <div style={{ width: 'var(--size-chat-floor)', boxSizing: 'border-box', padding: '0 var(--space-24)' }}><Story /></div>],
  play: press('Always allow'),
};
export const LongerTexts: Story = {
  name: 'Texts 30% longer, narrow',
  decorators: Narrow.decorators,
  args: {
    title: 'Your permission is needed to continue',
    summary: 'Run this command in the folder of your organisation',
    allowLabel: 'Allow this one time',
    alwaysAllowLabel: 'Always allow from now on',
    denyLabel: 'Do not allow it',
    changeLabel: 'Change how this organisation asks you for permission',
    save: {
      ...save,
      sentence: 'From now on, always allow every command that starts with these words',
      notes: [
        { text: 'Much wider than this request: anything at all can be written after these words, in any chat.', tone: 'warning' },
        { text: 'It does not cover the rest of this command, so Claude Code may still stop and ask you again.' },
      ],
      scope: 'Applies to every chat of this organisation on this computer. You can remove it later in Settings, under Permissions.',
      confirmLabel: 'Save this and allow it',
      cancelLabel: 'Cancel and go back',
      edit: { ...edit, label: 'Change it' },
    },
  },
  play: press('Always allow from now on'),
};
export const NotLast: Story = { args: { last: false } };
export const Resolved: Story = { args: { resolvedLabel: 'Permission: gh workflow run build.yml' } };
export const Leaving: Story = { args: { leaving: true } };
export const Unreadable: Story = {
  args: {
    unreadable: { message: 'The app could not show this question as a card. Claude can ask it in the chat instead.', askLabel: 'Ask in the chat instead' },
  },
};

/** A mini thread: the card, then a line below it, so the gap closing under the fold can be seen. */
function Demo({ resolved, count = 1 }: { resolved?: boolean; count?: number }) {
  const [cards, setCards] = useState(() => Array.from({ length: count }, (_, i) => ({ id: i, state: 'pending' as 'pending' | 'leaving' | 'resolved' | 'gone' })));
  const set = (id: number, state: 'pending' | 'leaving' | 'resolved' | 'gone') => setCards((cs) => cs.map((c) => (c.id === id ? { ...c, state } : c)));
  return (
    <div role="log" aria-label="Thread" style={{ display: 'grid', gap: 'var(--space-32)' }}>
      <p style={{ margin: 0 }}>The agent is waiting.</p>
      {cards
        .filter((c) => c.state !== 'gone')
        .map((c) => (
          <PermissionCard
            key={c.id}
            title="Permission needed"
            summary="Run this command"
            code={{ text: `gh workflow run build-${c.id + 1}.yml` }}
            allowLabel="Allow"
            denyLabel="Deny"
            last={c.id === cards.length - 1}
            leaving={c.state === 'leaving'}
            resolvedLabel={resolved && (c.state === 'leaving' || c.state === 'resolved') ? 'Permission: gh workflow run build.yml' : undefined}
            onAllow={() => set(c.id, 'leaving')}
            onDeny={() => set(c.id, 'leaving')}
            onLeft={() => set(c.id, resolved ? 'resolved' : 'gone')}
          />
        ))}
      <p style={{ margin: 0 }}>Next message from the agent.</p>
      <Button variant="quiet" size="sm" onClick={() => setCards(Array.from({ length: count }, (_, i) => ({ id: i, state: 'pending' })))}>Reset</Button>
    </div>
  );
}

export const LeavingWithRemoval: Story = { name: 'Leaving: fade, fold, removal', decorators: [], render: () => <Demo /> };
export const LeavingIntoResolvedLine: Story = { name: 'Leaving into a resolved line', decorators: [], render: () => <Demo resolved /> };
export const TwoCardsInARow: Story = { name: 'Two cards in a row (focus moves to the next)', decorators: [], render: () => <Demo count={2} /> };
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  decorators: [],
  parameters: { docs: { description: { story: 'With the system setting "Reduce motion" the exit takes one frame: no fold animation, the slot is at its end size and `onLeft` fires after that frame. Turn the setting on and press Allow.' } } },
  render: () => <Demo resolved />,
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { TextInput } from '../TextInput/TextInput';
import { StateGrid } from '../_internal/controls-story-kit';
import { ConfirmDialog, Dialog } from './Dialog';
import type { ConfirmVariant } from './Dialog';

const meta: Meta<typeof Dialog> = {
  title: 'Molecules/Dialog',
  tags: ['autodocs'],
  component: Dialog,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A dialog is its own view, so it has exactly one primary (a red solid fill only when the act destroys work in progress). The scrim is `bg.scrim`; the surface is the overlay (`bg.overlay`, `shadow.lg`, radius `xl`), 440 wide (`sm`) or 640 (`lg`). It renders in a portal, makes the rest of the page `inert`, traps Tab, moves focus in (first field of a form; the safe button of a confirmation: the primary, or Cancel when the primary is destructive; the close button for read-only content) and returns it on close. Escape equals the cancel button. A scrim click closes only non-destructive dialogs. `ConfirmDialog` is the `alertdialog` form: choice, destructive and command. Stories draw each one `inline` (no portal, no trap) so the grids can show them side by side; the Playground opens the real thing.',
      },
    },
  },
  args: { title: 'Change look', size: 'sm' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'lg'] }, role: { control: 'inline-radio', options: ['dialog', 'alertdialog'] } },
};
export default meta;
type Kind = 'form' | 'read-only' | ConfirmVariant;

interface PlaygroundProps {
  kind: Kind;
  busy: boolean;
  error: boolean;
}

function Demo({ kind, busy, error }: PlaygroundProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const errorProps = error ? { error: 'Could not finish. Nothing was changed.', errorActionLabel: 'Try again' } : {};
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open the dialog</Button>
      {kind === 'form' ? (
        <Dialog
          open={open}
          onClose={close}
          title="Change look"
          size="lg"
          closeLabel="Close"
          {...errorProps}
          actions={
            <>
              <Button variant="ghost" onClick={close}>Cancel</Button>
              <Button variant="primary" loading={busy} onClick={close}>Save look</Button>
            </>
          }
        >
          <TextInput aria-label="Name" defaultValue="Nora (Engineering)" />
        </Dialog>
      ) : null}
      {kind === 'read-only' ? (
        <Dialog open={open} onClose={close} title="Running work" size="lg" closeLabel="Close">
          <p>Two chats are running. Nora is writing a release note and Ivo is checking a layout.</p>
        </Dialog>
      ) : null}
      {kind === 'choice' || kind === 'destructive' || kind === 'command' ? (
        <ConfirmDialog
          open={open}
          variant={kind}
          title={kind === 'choice' ? 'Close the chat with Ivo?' : kind === 'destructive' ? 'Close Nora’s chat' : 'Run this command as you?'}
          confirmLabel={kind === 'choice' ? 'Hand over' : kind === 'destructive' ? 'Stop and close' : 'Run'}
          alternativeLabel={kind === 'choice' ? 'Close without handover' : undefined}
          cancelLabel={kind === 'destructive' ? 'Keep waiting' : 'Cancel'}
          command={kind === 'command' ? 'npm run build' : undefined}
          busy={busy}
          onConfirm={close}
          onAlternative={close}
          onCancel={close}
          {...errorProps}
        >
          {kind === 'choice' ? 'Ivo has open work. Hand it over to keep it, or close without it.' : kind === 'destructive' ? 'Nora is still working. Closing the chat stops that work.' : 'The agent wants to run:'}
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

export const Playground: StoryObj<PlaygroundProps> = {
  args: { kind: 'destructive', busy: false, error: false },
  argTypes: { kind: { control: 'select', options: ['form', 'read-only', 'choice', 'destructive', 'command'] } },
  render: (args) => <Demo {...args} />,
};

const noop = () => undefined;
function confirm(variant: ConfirmVariant, busy: boolean, error: boolean) {
  const props = { onConfirm: noop, onCancel: noop, busy, ...(error ? { error: 'Could not finish. Nothing was changed.', errorActionLabel: 'Try again' } : {}) };
  if (variant === 'choice') {
    return (
      <ConfirmDialog inline open variant="choice" title="Close the chat with Ivo?" confirmLabel="Hand over" alternativeLabel="Close without handover" cancelLabel="Cancel" onAlternative={noop} {...props}>
        Ivo has open work. Hand it over to keep it, or close without it.
      </ConfirmDialog>
    );
  }
  if (variant === 'destructive') {
    return (
      <ConfirmDialog inline open variant="destructive" title="Close Nora’s chat" confirmLabel="Stop and close" cancelLabel="Keep waiting" {...props}>
        Nora is still working. Closing the chat stops that work.
      </ConfirmDialog>
    );
  }
  return (
    <ConfirmDialog inline open variant="command" title="Run this command as you?" command="npm run build" confirmLabel="Run" cancelLabel="Cancel" {...props}>
      The agent wants to run:
    </ConfirmDialog>
  );
}

const variants: ConfirmVariant[] = ['choice', 'destructive', 'command'];
const labels: Record<ConfirmVariant, string> = { choice: 'choice', destructive: 'destructive', command: 'command' };
const stateSets = {
  open: ['open', 'busy'] as const,
  error: ['error'] as const,
};

function Grid({ set }: { set: keyof typeof stateSets }) {
  const states = stateSets[set];
  return (
    <StateGrid
      states={states}
      rows={variants.map((variant) => ({ label: labels[variant], render: (s: string) => confirm(variant, s === 'busy', s === 'error') }))}
    />
  );
}

export const StateGridStory: StoryObj = {
  name: 'State grid: open and busy',
  render: () => <Grid set="open" />,
};

export const ErrorStateGrid: StoryObj = {
  name: 'State grid: error',
  render: () => <Grid set="error" />,
};

function Content() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-24)', justifyItems: 'start', width: '100%' }}>
      <Dialog inline open onClose={noop} title="Change look" size="lg" closeLabel="Close" actions={<><Button variant="ghost">Cancel</Button><Button variant="primary">Save look</Button></>}>
        <TextInput aria-label="Name" defaultValue="Nora (Engineering)" />
      </Dialog>
      <Dialog inline open onClose={noop} title="Running work" size="lg" closeLabel="Close">
        <p>Two chats are running. Nora is writing a release note and Ivo is checking a layout.</p>
      </Dialog>
    </div>
  );
}

export const FormAndContent: StoryObj = {
  name: 'Form and read-only content (lg, with close button)',
  render: () => <Content />,
};

function LongContentDemo() {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Open the dialog</Button>
      <Dialog
        open={open}
        onClose={close}
        title="Skills: Design"
        size="lg"
        closeLabel="Close"
        actions={<Button variant="primary" onClick={close}>Done</Button>}
      >
        {Array.from({ length: 40 }, (_, i) => (
          <p key={i}>Skill {i + 1}: a short description that fills a line of the list.</p>
        ))}
      </Dialog>
    </div>
  );
}

export const LongContent: StoryObj = {
  name: 'Long content (stays in the window, body scrolls)',
  parameters: { layout: 'fullscreen' },
  render: () => <LongContentDemo />,
};

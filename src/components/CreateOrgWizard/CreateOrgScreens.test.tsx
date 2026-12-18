import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { SummarySection } from './CreateOrgScreens';
import {
  CreateOrgAsking,
  CreateOrgDone,
  CreateOrgFailed,
  WizardEntryCards,
  WizardFolder,
  WizardGateChanges,
  WizardGates,
  WizardSummary,
} from './CreateOrgScreens';
import { CreateOrgRun, WizardConfirmDialog } from './CreateOrgWizard';

describe('WizardSummary', () => {
  const section: SummarySection = {
    id: 'name',
    title: 'Name and id',
    editLabel: 'Edit',
    editAriaLabel: 'Edit: Name and id',
    items: [
      { id: 'n', question: 'Name', answer: 'Acme' },
      { id: 'b', question: 'Online backup', later: true },
    ],
  };
  const props = {
    laterLabel: 'Later',
    laterNote: 'Becomes a to-do in your hq.',
    sections: [section],
    todos: { title: 'To-dos this setup adds: 2', levels: [{ id: 'h', urgencyLabel: 'High', label: 'Set up the backup', urgency: 'high' as const }, { id: 'n', urgencyLabel: 'Normal', label: 'Pick a look', urgency: 'normal' as const }], emptyText: 'This setup adds no to-dos.' },
  };

  it('draws a dl per section with an Edit button named for the step', async () => {
    const onEdit = vi.fn();
    const { container } = render(<WizardSummary {...props} sections={[{ ...section, onEdit }]} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Name and id' })).toBeInTheDocument();
    expect(container.querySelector('dl dt')?.textContent).toBe('Name');
    expect(screen.getByText('Becomes a to-do in your hq.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit: Name and id' }));
    expect(onEdit).toHaveBeenCalled();
  });

  it('draws one row per to-do: a High chip or a plain urgency word, then the text', () => {
    const { container } = render(<WizardSummary {...props} />);
    const rows = container.querySelectorAll('.ds-wizard-summary__todos li');
    expect(rows).toHaveLength(2);
    expect(rows[0]!.querySelector('.ds-chip')?.textContent).toBe('High');
    expect(rows[0]!.textContent).toBe('HighSet up the backup');
    expect(rows[1]!.querySelector('.ds-chip')).toBeNull();
    expect(rows[1]!.querySelector('.ds-wizard-summary__urgency')?.textContent).toBe('Normal');
    expect(rows[1]!.textContent).toBe('NormalPick a look');
  });

  it('shows the to-do title, and the empty line without levels', () => {
    const { rerender } = render(<WizardSummary {...props} />);
    expect(screen.getByRole('heading', { name: 'To-dos this setup adds: 2' })).toBeInTheDocument();
    rerender(<WizardSummary {...props} todos={{ ...props.todos, levels: [] }} />);
    expect(screen.getByText('This setup adds no to-dos.')).toBeInTheDocument();
  });
});

describe('WizardFolder', () => {
  it('offers Choose folder, then the path with Change', () => {
    const { rerender } = render(<WizardFolder text="Pick a folder." chooseLabel="Choose folder" changeLabel="Change" />);
    expect(screen.getByRole('button', { name: 'Choose folder' })).toBeInTheDocument();
    rerender(<WizardFolder text="Pick a folder." chooseLabel="Choose folder" changeLabel="Change" pathLabel="Folder" path="/Users/sam/acme" />);
    expect(screen.getByText('/Users/sam/acme').tagName).toBe('CODE');
    expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
  });

  it('caps the entries at five and shows the more line', () => {
    render(
      <WizardFolder
        text="x"
        chooseLabel="Choose folder"
        changeLabel="Change"
        pathLabel="Folder"
        path="/p"
        error="This folder is not empty."
        entries={['a', 'b', 'c', 'd', 'e', 'f']}
        moreLabel="+1 more"
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(screen.getByText('+1 more')).toBeInTheDocument();
    expect(screen.queryByText('f')).toBeNull();
  });
});

describe('WizardGates', () => {
  function Gates() {
    const [v, setV] = useState(['accept']);
    return (
      <WizardGates
        mode={{ legend: 'Gates', options: [{ id: 'accept', title: 'Accept as shown' }, { id: 'change', title: 'Change some of them' }], value: v, onChange: setV }}
        actionHeader="Action"
        meaningHeader="What it means"
        groups={[
          { id: 'free', title: 'On their own, and they tell you after', rows: [{ id: 'r', action: 'research', meaning: 'Looking things up' }] },
          { id: 'ok', title: 'Only with your explicit OK', rows: [{ id: 'd', action: 'deploy', meaning: 'Going live' }] },
        ]}
        notice="Your Legal only advises."
      />
    );
  }

  it('has a labelled table per group with the action id as the row header', () => {
    render(<Gates />);
    expect(screen.getByRole('heading', { level: 4, name: 'Only with your explicit OK' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Only with your explicit OK' });
    expect(within(table).getByRole('rowheader', { name: 'deploy' })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'What it means' })).toBeInTheDocument();
    expect(screen.getByText('Your Legal only advises.')).toBeInTheDocument();
  });

  it('has the mode cards as radios', () => {
    render(<Gates />);
    expect(screen.getByRole('radio', { name: 'Accept as shown' })).toBeChecked();
  });
});

describe('WizardGateChanges', () => {
  it('draws two labelled selects, stricter then looser, and reports the choice', async () => {
    const onStricter = vi.fn();
    const options = [{ value: 'merge', label: 'merge' }, { value: 'deploy', label: 'deploy' }];
    render(
      <WizardGateChanges
        stricter={{ label: 'Make something stricter', placeholder: 'Choose an action', options, value: '', onChange: onStricter }}
        looser={{ label: 'Make something looser', placeholder: 'Choose an action', options, value: '', onChange: () => undefined }}
      />,
    );
    const selects = screen.getAllByRole('combobox');
    expect(selects.map((s) => s.getAttribute('id') && (s as HTMLSelectElement).labels?.[0]?.textContent)).toEqual(['Make something stricter', 'Make something looser']);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Make something stricter' }), 'deploy');
    expect(onStricter).toHaveBeenCalledWith('deploy');
  });
});

describe('WizardEntryCards', () => {
  it('draws an h3 and Remove per card and an add button', async () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <WizardEntryCards
        addLabel="Add a repository"
        onAdd={onAdd}
        entries={[{ id: '1', title: 'Repository 1', removeLabel: 'Remove', onRemove, children: <input aria-label="Address" /> }]}
      />,
    );
    expect(screen.getByRole('region', { name: 'Repository 1' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a repository' }));
    expect(onRemove).toHaveBeenCalled();
    expect(onAdd).toHaveBeenCalled();
  });
});

describe('CreateOrgRun', () => {
  it('lists the milestones and the details disclosure', () => {
    render(
      <CreateOrgRun
        title="Creating Acme"
        phase="Writing files"
        elapsed="0:42"
        elapsedLabel="Elapsed time 0:42"
        milestonesLabel="What the setup has written so far"
        milestones={[{ id: 'a', label: 'Org settings written (org.yaml)', done: true, stateWord: 'Done' }]}
        stopLabel="Stop"
        detailsLabel="Show details"
        details="step one"
      />,
    );
    expect(screen.getByRole('heading', { name: 'Creating Acme' })).toHaveFocus();
    expect(screen.getByRole('list', { name: 'What the setup has written so far' })).toBeInTheDocument();
    expect(screen.getByText('Show details')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});

describe('CreateOrgAsking', () => {
  function Asking({ onSend }: { onSend: () => void }) {
    const [value, setValue] = useState('');
    return (
      <CreateOrgAsking
        title="The setup has a question"
        message={<p>Keep it?</p>}
        yesLabel="Yes"
        noLabel="No"
        replyLabel="Or reply in your own words"
        replyHint="Enter to send, Shift+Enter for a new line"
        sendLabel="Send"
        value={value}
        onChange={setValue}
        onSend={onSend}
      />
    );
  }

  it('focuses the heading, has Yes and No, and enables Send once there is text', async () => {
    const onSend = vi.fn();
    render(<Asking onSend={onSend} />);
    expect(screen.getByRole('heading', { name: 'The setup has a question' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Yes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: /reply in your own words/ }), 'ok{Enter}');
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });
});

describe('CreateOrgDone', () => {
  const skills = { title: 'Bring your skills', hint: 'Optional.', importFolderLabel: 'Import from a folder…', importLinkLabel: 'Import from a link…' };

  it('draws the checklist with named marks and one primary', () => {
    render(
      <CreateOrgDone
        title="Acme is ready"
        checklistLabel="What was set up"
        items={[
          { id: 'a', tone: 'done', stateWord: 'Done', text: 'hq created in /x' },
          { id: 'b', tone: 'action', stateWord: 'Needs your action', text: 'Add-on not installed. To install it later, run:', command: 'claude plugin install x' },
        ]}
        skills={skills}
        openLabel="Open your chief of staff"
        detailsLabel="Show details"
      />,
    );
    expect(screen.getByRole('heading', { name: 'Acme is ready' })).toHaveFocus();
    expect(within(screen.getByRole('list', { name: 'What was set up' })).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Needs your action' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Bring your skills' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open your chief of staff' })).toBeInTheDocument();
  });

  it('shows the opening failure line', () => {
    render(<CreateOrgDone title="t" checklistLabel="l" items={[]} skills={skills} openLabel="Open" openError="The org could not be added to the app." detailsLabel="d" />);
    expect(screen.getByRole('alert')).toHaveTextContent('could not be added');
  });
});

describe('CreateOrgFailed', () => {
  it('shows the banner, heading, message and both actions', async () => {
    const onRetry = vi.fn();
    render(
      <CreateOrgFailed
        bannerText="The setup stopped."
        title="The org was not created"
        message="Error: boom"
        keptLine="Your answers are kept until you close this window."
        retryLabel="Try again"
        onRetry={onRetry}
        backLabel="Back to summary"
        detailsLabel="Show details"
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('The setup stopped.');
    expect(screen.getByRole('heading', { name: 'The org was not created' })).toHaveFocus();
    expect(screen.getByText('Error: boom')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Back to summary' })).toBeInTheDocument();
  });

  it('hides Try again when the folder is touched', () => {
    render(<CreateOrgFailed bannerText="b" title="Created with problems" message="m" keptLine="k" backLabel="Back to summary" detailsLabel="d" />);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe('wizard dialogs', () => {
  it('Stop is an alertdialog with the safe action first and focused', () => {
    render(<WizardConfirmDialog open title="Stop creating the org?" message="Files already written stay in /x. Nothing is deleted." keepLabel="Keep going" leaveLabel="Stop" onKeep={() => undefined} onLeave={() => undefined} />);
    const dialog = screen.getByRole('alertdialog', { name: 'Stop creating the org?' });
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons[0]).toHaveTextContent('Keep going');
    expect(buttons[0]).toHaveFocus();
  });
});

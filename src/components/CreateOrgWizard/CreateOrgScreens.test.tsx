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

describe('CreateOrgAsking slots', () => {
  const base = { title: 't', message: <p>Q</p>, replyLabel: 'Your reply', replyHint: 'h', sendLabel: 'Send', value: '', onChange: () => {} };

  it('draws no Stop, slot or details by default', () => {
    const { container } = render(<CreateOrgAsking {...base} />);
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    expect(container.querySelector('.ds-wizard-asking__slot')).toBeNull();
    expect(container.querySelector('.ds-disclosure')).toBeNull();
  });

  it('draws a quiet Stop that calls onStop, and a busy one is aria-busy and ignores clicks', async () => {
    const onStop = vi.fn();
    const { rerender } = render(<CreateOrgAsking {...base} stopLabel="Stop" onStop={onStop} />);
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    rerender(<CreateOrgAsking {...base} stopLabel="Stop" onStop={onStop} stopBusy />);
    await userEvent.click(screen.getByRole('button', { name: /Stop/ }));
    expect(screen.getByRole('button', { name: /Stop/ })).toHaveAttribute('aria-busy', 'true');
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('draws children and a details disclosure', () => {
    render(
      <CreateOrgAsking {...base} detailsLabel="Show details" details={<p>Raw output</p>}>
        <p>Permission card</p>
      </CreateOrgAsking>,
    );
    expect(screen.getByText('Permission card')).toBeInTheDocument();
    expect(screen.getByText('Show details')).toBeInTheDocument();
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

  it('draws no skills section when skills is unset', () => {
    render(<CreateOrgDone title="t" checklistLabel="l" items={[]} openLabel="Open" detailsLabel="d" />);
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  it('draws a node as details, and a string in a code block', async () => {
    const { container, rerender } = render(
      <CreateOrgDone title="t" checklistLabel="l" items={[]} openLabel="Open" detailsLabel="Show details" details={<p>Rendered note</p>} />,
    );
    await userEvent.click(screen.getByText('Show details'));
    expect(screen.getByText('Rendered note')).toBeInTheDocument();
    expect(container.querySelector('pre')).toBeNull();
    rerender(<CreateOrgDone title="t" checklistLabel="l" items={[]} openLabel="Open" detailsLabel="Show details" details="plain text" />);
    expect(container.querySelector('pre')).toHaveTextContent('plain text');
  });

  it('shows the opening failure line', () => {
    render(<CreateOrgDone title="t" checklistLabel="l" items={[]} skills={skills} openLabel="Open" openError="The org could not be added to the app." detailsLabel="d" />);
    expect(screen.getByRole('alert')).toHaveTextContent('could not be added');
  });
});

describe('WizardFolder error', () => {
  it('draws the error under the chosen path', () => {
    render(<WizardFolder text="Pick" chooseLabel="Choose" changeLabel="Change" path="/x" pathLabel="Folder" error="Not empty." />);
    expect(screen.getByText('Not empty.')).toBeInTheDocument();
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

describe('WizardGates and WizardSummary error and heading', () => {
  const gateProps = { mode: { legend: 'Mode', options: [{ id: 'a', title: 'Accept' }], value: ['a'], onChange: () => {} }, groups: [], actionHeader: 'Action', meaningHeader: 'Meaning' };

  it('draws no error and no invalid state by default', () => {
    const { container } = render(<WizardGates {...gateProps} />);
    expect(container.querySelector('.ds-field__error')).toBeNull();
    expect(container.querySelector('.ds-wizard-gates')).not.toHaveAttribute('aria-invalid');
  });

  it('WizardGates draws its error with the field error look and links it', () => {
    const { container } = render(<WizardGates {...gateProps} error="Choose how to continue." />);
    const group = container.querySelector('.ds-wizard-gates') as HTMLElement;
    const message = screen.getByText('Choose how to continue.');
    expect(message.closest('.ds-field__error')).not.toBeNull();
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group.getAttribute('aria-describedby')).toBe(message.closest('.ds-field__error')?.id);
  });

  const summary = { laterLabel: 'Later', laterNote: 'n', sections: [{ id: 's', title: 'Name', editLabel: 'Edit', editAriaLabel: 'Edit: Name', items: [] }] };

  it('WizardSummary draws a group heading and drops the section titles a level', () => {
    render(<WizardSummary {...summary} heading="Your answers" />);
    expect(screen.getByRole('heading', { level: 3, name: 'Your answers' })).toHaveClass('ds-wizard-subhead');
    expect(screen.getByRole('heading', { level: 4, name: 'Name' })).toBeInTheDocument();
  });

  it('WizardSummary draws no section Edit without editLabel, and one heading action', () => {
    render(<WizardSummary {...summary} heading="Your answers" headingAction={<button type="button">Edit all</button>} sections={[{ id: 's', title: 'Name', items: [] }]} />);
    expect(screen.queryByRole('button', { name: 'Edit: Name' })).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Edit all' })).toBeInTheDocument();
  });

  it('WizardSummary keeps h3 sections without a heading, and draws its error', () => {
    const { container, rerender } = render(<WizardSummary {...summary} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Name' })).toBeInTheDocument();
    expect(container.querySelector('.ds-field__error')).toBeNull();
    rerender(<WizardSummary {...summary} error="Fix the answers." />);
    expect(container.querySelector('.ds-wizard-summary')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Fix the answers.').closest('.ds-field__error')).not.toBeNull();
  });
});

describe('WizardGateChanges per-gate mode', () => {
  it('draws one Select per gate labelled "{id} ({tier})" and reports the change', async () => {
    const onGateChange = vi.fn();
    render(
      <WizardGateChanges
        gates={[
          { id: 'merge', currentTier: 'notice', options: [{ value: 'ok', label: 'Only with your OK' }] },
          { id: 'deploy', currentTier: 'ok', options: [{ value: 'notice', label: 'Tell me first' }] },
        ]}
        values={{ merge: '', deploy: 'notice' }}
        onGateChange={onGateChange}
        gatePlaceholder="Keep as is"
      />,
    );
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
    expect(screen.getByRole('combobox', { name: 'deploy (ok)' })).toHaveValue('notice');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'merge (notice)' }), 'ok');
    expect(onGateChange).toHaveBeenCalledWith('merge', 'ok');
  });
});

describe('CreateOrgAsking Stop placement', () => {
  it('puts Stop in a footer after the reply box and details, as the run does', () => {
    const base = { title: 't', message: <p>Q</p>, replyLabel: 'Your reply', replyHint: 'h', sendLabel: 'Send', value: '', onChange: () => {} };
    const { container } = render(<CreateOrgAsking {...base} stopLabel="Stop" onStop={() => {}} />);
    const footers = container.querySelectorAll('footer.ds-wizard__footer');
    const last = footers[footers.length - 1] as HTMLElement;
    expect(within(last).getByRole('button', { name: 'Stop' })).toBeInTheDocument();
    expect(container.querySelector('.ds-wizard__footer:not(footer)')).not.toContainElement(screen.getByRole('button', { name: 'Stop' }));
  });
});

describe('status marks', () => {
  it('Failed: the cross is the title icon size (20) and sits in the mark box on the title line', () => {
    const { container } = render(<CreateOrgFailed bannerText="b" title="The org was not created" message="m" keptLine="k" backLabel="Back" detailsLabel="d" />);
    const mark = container.querySelector('.ds-wizard-failed__head > .ds-wizard-mark') as HTMLElement;
    expect(mark.querySelector('.ds-icon--20')).not.toBeNull();
  });

  it('Done: check and alert marks use the 20 icon size', () => {
    const { container } = render(
      <CreateOrgDone title="t" checklistLabel="l" items={[{ id: 'a', tone: 'done', stateWord: 'Done', text: 'x' }, { id: 'b', tone: 'action', stateWord: 'Needs', text: 'y' }]} openLabel="Open" detailsLabel="d" />,
    );
    expect(container.querySelectorAll('.ds-wizard-mark .ds-icon--20')).toHaveLength(2);
  });

  it('Run: the done check has the ring size (16) and the waiting ring is an empty mark box', () => {
    const { container } = render(
      <CreateOrgRun
        title="t"
        phase="p"
        elapsed="0:01"
        elapsedLabel="e"
        milestonesLabel="m"
        stopLabel="Stop"
        milestones={[{ id: 'a', label: 'A', done: true, stateWord: 'Done' }, { id: 'b', label: 'B', done: false, stateWord: 'Waiting' }]}
      />,
    );
    const marks = container.querySelectorAll('.ds-wizard-run__mark');
    expect(marks[0]?.querySelector('.ds-icon--16')).not.toBeNull();
    expect(marks[1]).toBeEmptyDOMElement();
  });
});

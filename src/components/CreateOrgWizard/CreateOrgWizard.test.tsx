import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChoiceCards, CreateOrgRun, CreateOrgWizard, WizardConfirmDialog } from './CreateOrgWizard';
import { WizardBody, WizardHelp, WizardSubhead } from './WizardParts';
import { WizardGateMoves } from './WizardGateMoves';
import type { GateMove } from './WizardGateMoves';

const stages = [
  { id: 'ready', label: 'Get ready', duration: 'about 2 min', state: 'done' as const },
  { id: 'describe', label: 'Describe your company', duration: 'about 5 min', state: 'current' as const },
  { id: 'build', label: 'Build', state: 'upcoming' as const },
];
const steps = [
  { id: 'lang', label: 'Language', state: 'done' as const, stateWord: 'Done' },
  { id: 'purpose', label: 'Purpose', state: 'current' as const },
  { id: 'name', label: 'Name', state: 'unvisited' as const },
];
const base = {
  title: 'Create a new org',
  backLabel: 'Back',
  onBack: () => undefined,
  stagesLabel: 'Your progress',
  stages,
  stepsLabel: 'Steps',
  steps,
  stepTitle: 'Purpose',
  stepKey: 'purpose',
  counter: 'Step 2 of 6',
  nextLabel: 'Next',
};

describe('CreateOrgWizard', () => {
  it('marks the current stage and step with aria-current and numbers the stages', () => {
    render(<CreateOrgWizard {...base} />);
    expect(screen.getByRole('dialog', { name: 'Create a new org' })).toHaveAttribute('aria-modal', 'true');
    const items = screen.getAllByRole('listitem').filter((li) => li.classList.contains('ds-wizard__stage'));
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('list', { name: 'Your progress' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Steps' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Purpose/ })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Name' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('heading', { level: 2, name: 'Purpose' })).toBeInTheDocument();
  });

  it('shows a read-only step list and the state of each stage and step in words', () => {
    render(<CreateOrgWizard {...base} stepsReadOnly stateWords={{ done: 'Done', current: 'Current', upcoming: 'Upcoming' }} />);
    expect(screen.queryByRole('button', { name: /Purpose/ })).not.toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Steps' });
    const items = nav.querySelectorAll('li > span');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[1]).toHaveTextContent('PurposeCurrent');
    expect(items[2]).toHaveTextContent('NameUpcoming');
    const stage = screen.getByRole('list', { name: 'Your progress' }).querySelectorAll('li');
    expect(stage[0]).toHaveTextContent('Done');
    expect(stage[2]).toHaveTextContent('Upcoming');
  });

  it('keeps the step buttons and adds no words while the new props are unset', () => {
    render(<CreateOrgWizard {...base} />);
    expect(screen.getByRole('button', { name: /Language\s*Done/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
  });

  it('means Next on Enter in a text input and on Cmd+Enter, and moves focus to the heading on a new step', async () => {
    const onNext = vi.fn();
    const { rerender } = render(
      <CreateOrgWizard {...base} onNext={onNext}>
        <input aria-label="Name" />
      </CreateOrgWizard>,
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), '{Enter}');
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    expect(onNext).toHaveBeenCalledTimes(2);
    rerender(<CreateOrgWizard {...base} stepKey="name" stepTitle="Name" onNext={onNext} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Name' })).toHaveFocus();
  });
});

describe('ChoiceCards', () => {
  it('uses native radios and reports the chosen card', async () => {
    function Demo() {
      const [value, setValue] = useState<string[]>([]);
      return <ChoiceCards legend="Setup type" options={[{ id: 'express', title: 'Express' }, { id: 'advanced', title: 'Advanced', suggested: 'Suggested' }]} value={value} onChange={setValue} />;
    }
    render(<Demo />);
    await userEvent.click(screen.getByRole('radio', { name: /Advanced/ }));
    expect(screen.getByRole('radio', { name: /Advanced/ })).toBeChecked();
    expect(screen.getByRole('group', { name: 'Setup type' })).toBeInTheDocument();
  });
});

describe('CreateOrgRun and WizardConfirmDialog', () => {
  it('lists milestones with hidden state words and no progress bar', () => {
    render(
      <CreateOrgRun title="Creating Acme" phase="Writing files" elapsed="0:42" elapsedLabel="Elapsed time 0:42" milestonesLabel="What the setup has written so far" stopLabel="Stop"
        milestones={[{ id: 'a', label: 'Org settings written (org.yaml)', done: true, stateWord: 'Done' }, { id: 'b', label: 'State file written', done: false, stateWord: 'Waiting' }]} />,
    );
    expect(screen.getByRole('heading', { name: 'Creating Acme' })).toHaveFocus();
    expect(screen.getByRole('list', { name: 'What the setup has written so far' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('puts the safe action first as the primary and focuses it', async () => {
    const onLeave = vi.fn();
    render(<WizardConfirmDialog inline open title="Discard this setup?" message="Your answers are not saved anywhere." keepLabel="Keep editing" leaveLabel="Discard" onKeep={() => undefined} onLeave={onLeave} />);
    const dialog = screen.getByRole('alertdialog', { name: 'Discard this setup?' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveClass('ds-button--primary');
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onLeave).toHaveBeenCalledOnce();
  });
});

describe('CreateOrgWizard shell additions', () => {
  it('draws a subhead and help under the title', () => {
    render(<CreateOrgWizard {...base} subhead="What you will need" help="Takes two minutes." />);
    expect(screen.getByRole('heading', { level: 3, name: 'What you will need' })).toBeInTheDocument();
    expect(screen.getByText('Takes two minutes.')).toHaveClass('ds-wizard-help');
  });

  it('hides the title and the footer on request and as a stage', () => {
    const { rerender } = render(<CreateOrgWizard {...base} titleHidden footerHidden />);
    expect(screen.queryByRole('heading', { level: 2, name: 'Purpose' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    rerender(<CreateOrgWizard {...base} variant="stage"><p>Running</p></CreateOrgWizard>);
    expect(screen.queryByRole('heading', { level: 2, name: 'Purpose' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(screen.queryByText('Step 2 of 6')).toBeNull();
    expect(screen.getByText('Running')).toBeInTheDocument();
  });

  it('keeps the title and footer when the new props are unset', () => {
    const { container } = render(<CreateOrgWizard {...base} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(container.querySelector('.ds-wizard__step-body')).toBeNull();
  });

  it('plays the enter transition only after the step changes, and only when asked', () => {
    const { container, rerender } = render(<CreateOrgWizard {...base} animateStep />);
    const body = () => container.querySelector('.ds-wizard__step-body');
    expect(body()).not.toHaveClass('ds-enter');
    rerender(<CreateOrgWizard {...base} animateStep stepKey="name" stepTitle="Name" />);
    expect(body()).toHaveClass('ds-enter');
    expect(screen.getByRole('heading', { level: 2, name: 'Name' })).toHaveFocus();
    rerender(<CreateOrgWizard {...base} stepKey="repos" stepTitle="Repos" />);
    expect(container.querySelector('.ds-enter')).toBeNull();
  });
});

describe('Wizard parts', () => {
  it('WizardSubhead picks its level and WizardHelp links by id', () => {
    render(
      <>
        <WizardSubhead level={4}>Sub</WizardSubhead>
        <WizardHelp id="h">Help</WizardHelp>
      </>,
    );
    expect(screen.getByRole('heading', { level: 4, name: 'Sub' })).toBeInTheDocument();
    expect(screen.getByText('Help')).toHaveAttribute('id', 'h');
  });

  it('WizardBody renders paragraphs and children', () => {
    render(
      <WizardBody paragraphs={['First.', 'Second.']}>
        <p>Third.</p>
      </WizardBody>,
    );
    expect(screen.getAllByText(/\./)).toHaveLength(3);
  });
});

describe('ChoiceCards error', () => {
  const options = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }];
  it('shows the error, marks the group invalid and links the message', () => {
    render(<ChoiceCards legend="Pick" help="Help" error="Choose one." options={options} value={[]} onChange={() => undefined} />);
    const group = screen.getByRole('group', { name: 'Pick' });
    expect(group).toHaveAttribute('aria-invalid', 'true');
    const error = screen.getByText('Choose one.').closest('p');
    expect(group.getAttribute('aria-describedby')).toContain(error?.id ?? 'none');
  });

  it('draws nothing when unset', () => {
    render(<ChoiceCards legend="Pick" options={options} value={[]} onChange={() => undefined} />);
    const group = screen.getByRole('group', { name: 'Pick' });
    expect(group).not.toHaveAttribute('aria-invalid');
    expect(group).not.toHaveAttribute('aria-describedby');
  });
});

describe('WizardGateMoves', () => {
  function Demo() {
    const [rows, setRows] = useState<GateMove[]>([{ id: 'm1', action: '', tier: '' }]);
    let n = 1;
    return (
      <WizardGateMoves
        rows={rows}
        onChange={setRows}
        actionLabel="Action"
        actionPlaceholder="Choose an action"
        actions={[{ value: 'merge', label: 'merge' }]}
        tierLabel="Approval"
        tierPlaceholder="Choose an approval"
        tiers={[{ value: 'ok', label: 'Ask first' }, { value: 'free', label: 'On their own' }]}
        addLabel="Add a move"
        removeLabel={(position) => `Remove move ${position}`}
        newId={() => `n${(n += 1)}`}
      />
    );
  }

  it('adds, edits and removes rows', async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a move' }));
    expect(screen.getAllByRole('combobox', { name: 'Action' })).toHaveLength(2);
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Approval' }).at(1) as HTMLElement, 'ok');
    expect(screen.getAllByRole('combobox', { name: 'Approval' })[1]).toHaveValue('ok');
    await userEvent.click(screen.getByRole('button', { name: 'Remove move 1' }));
    expect(screen.getAllByRole('combobox', { name: 'Action' })).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Approval' })).toHaveValue('ok');
  });
});

describe('CreateOrgWizard centring', () => {
  it('centres the column when there is no step list', () => {
    const { container, rerender } = render(<CreateOrgWizard {...base} steps={undefined} stepsLabel={undefined}><p>x</p></CreateOrgWizard>);
    expect(container.querySelector('.ds-wizard__main')).toHaveClass('is-centered');
    rerender(<CreateOrgWizard {...base}><p>x</p></CreateOrgWizard>);
    expect(container.querySelector('.ds-wizard__main')).not.toHaveClass('is-centered');
  });

  it('centres a stage view too when there is no step list', () => {
    const { container } = render(<CreateOrgWizard {...base} steps={undefined} stepsLabel={undefined} variant="stage"><p>x</p></CreateOrgWizard>);
    const main = container.querySelector('.ds-wizard__main');
    expect(main).toHaveClass('is-stage');
    expect(main).toHaveClass('is-centered');
  });
});

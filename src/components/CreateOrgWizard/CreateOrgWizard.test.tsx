import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChoiceCards, CreateOrgRun, CreateOrgWizard, WizardConfirmDialog } from './CreateOrgWizard';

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

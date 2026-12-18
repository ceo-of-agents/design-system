import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillCheck, SkillContent, SkillDetail, SkillEditor, SkillFacts, SkillFiles, SkillNeedsTools, SkillSection } from './SkillDetail';
import { expectNoA11yViolations } from '../_internal/axe';

describe('SkillDetail', () => {
  it('is an article with the name as h1 and sections as h2', () => {
    render(
      <SkillDetail title="Weekly report" chips={[{ label: 'Personal area' }, { label: 'Needs a check', tone: 'warning', icon: 'alert' }]} description="Writes it.">
        <SkillSection title="About">
          <SkillFacts label="About this skill" facts={[{ id: 'a', label: 'Size', value: '4 KB' }]} />
        </SkillSection>
      </SkillDetail>,
    );
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Weekly report' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'About' })).toBeInTheDocument();
    expect(screen.getByText('Needs a check')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'About' })).toBeInTheDocument();
  });

  it('announces a running check politely and shows findings and the allow button', async () => {
    const onAllow = vi.fn();
    const { rerender } = render(<SkillCheck runningText="Checking." runLabel="Run check" running />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking.');
    rerender(<SkillCheck findingsHeading="Findings" findings={['One']} runLabel="Run check again" primary allowLabel="Allow anyway" onAllow={onAllow} error="Could not read." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not read.');
    await userEvent.click(screen.getByRole('button', { name: 'Allow anyway' }));
    expect(onAllow).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Run check again' })).toBeInTheDocument();
  });

  it('draws one warning plate per role', () => {
    render(<SkillNeedsTools needs={[{ id: 'a', text: 'Needs Bash.', actionLabel: 'Ask for these tools' }, { id: 'b', text: 'Needs Web.', actionLabel: 'Ask for these tools' }]} />);
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Ask for these tools' })).toHaveLength(2);
  });

  it('toggles content as text with aria-pressed and names the header list', async () => {
    const onToggle = vi.fn();
    render(<SkillContent toggleLabel="Show as text" asText onToggle={onToggle} headerLabel="Header of SKILL.md" header={[{ id: 'n', label: 'name', value: 'x' }]} note="Only the first part of this skill is shown.">text</SkillContent>);
    const button = screen.getByRole('button', { name: 'Show as text' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalled();
    expect(screen.getByLabelText('Header of SKILL.md')).toBeInTheDocument();
  });

  it('shows the file tree with a polite file view', () => {
    render(<SkillFiles label="Files" nodes={[{ id: 'a', name: 'SKILL.md' }]}>Choose a file to read it. Nothing is ever run.</SkillFiles>);
    expect(screen.getByRole('tree', { name: 'Files' })).toBeInTheDocument();
    expect(screen.getByText(/Choose a file/).closest('[aria-live]')).toHaveAttribute('aria-live', 'polite');
  });

  it('editor: the leave plate is an alert, Save is the one primary, the text area is named by the path', async () => {
    const onSave = vi.fn();
    const props = {
      title: 'Edit Weekly report', backLabel: 'Back to the skill', filesLabel: 'Files', files: [{ path: 'SKILL.md', selected: true, changed: true }], notSavedLabel: 'Not saved',
      chooseText: 'Choose a file to edit.', textLabel: 'Text of SKILL.md', value: 'x', saveLabel: 'Save', onSave, checksHeading: 'Checks', checks: ['No problems found in the header.'],
      accountHeading: 'For your account', accountChecks: ['Meets the account rules.'],
    };
    const { container } = render(<SkillEditor {...props} leave={{ text: 'You have changes that are not saved.', keepLabel: 'Keep editing', leaveLabel: 'Leave without saving' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('You have changes that are not saved.');
    expect(screen.getByRole('textbox', { name: 'Text of SKILL.md' })).toBeInTheDocument();
    expect(screen.getByText('Not saved')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
});

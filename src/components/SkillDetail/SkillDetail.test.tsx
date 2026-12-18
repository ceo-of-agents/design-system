import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillCheck, SkillContent, SkillDetail, SkillEditor, SkillFacts, SkillFiles, SkillNeedsTools, SkillSection, SkillSuggestions } from './SkillDetail';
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

  it('editor: shows a save error as an alert and hides the checks blocks on request', () => {
    const props = {
      title: 'Edit Weekly report', backLabel: 'Back', filesLabel: 'Files', files: [{ path: 'SKILL.md', selected: true }], notSavedLabel: 'Not saved',
      chooseText: 'Choose a file to edit.', textLabel: 'Text of SKILL.md', value: 'x', saveLabel: 'Save', checksHeading: 'Checks', checks: ['Header ok.'],
      accountHeading: 'For your account', accountChecks: ['Account ok.'], accountNote: 'Account note.',
    };
    const { rerender } = render(<SkillEditor {...props} error="Could not save the file." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save the file.');
    expect(screen.getByText('For your account')).toBeInTheDocument();
    rerender(<SkillEditor {...props} accountChecksHidden />);
    expect(screen.queryByText('For your account')).toBeNull();
    expect(screen.queryByText('Account note.')).toBeNull();
    expect(screen.getByText('Header ok.')).toBeInTheDocument();
    rerender(<SkillEditor {...props} checksHidden />);
    expect(screen.queryByText('Checks')).toBeNull();
    expect(screen.queryByText('Header ok.')).toBeNull();
  });

  it('editor: hideBackButton hides its own back button, which shows by default', () => {
    const props = {
      title: 'Edit Weekly report', backLabel: 'Back to skills', filesLabel: 'Files', files: [{ path: 'SKILL.md', selected: true }], notSavedLabel: 'Not saved',
      chooseText: 'Choose a file to edit.', textLabel: 'Text of SKILL.md', value: 'x', saveLabel: 'Save', checksHeading: 'Checks', checks: ['Header ok.'],
      accountHeading: 'For your account', accountChecks: ['Account ok.'],
    };
    const { rerender } = render(<SkillEditor {...props} />);
    expect(screen.getByRole('button', { name: 'Back to skills' })).toBeInTheDocument();
    rerender(<SkillEditor {...props} hideBackButton />);
    expect(screen.queryByRole('button', { name: 'Back to skills' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Edit Weekly report' })).toBeInTheDocument();
  });

  describe('SkillSuggestions', () => {
    const base = { id: 'a', avatar: <span data-testid="av">D</span>, title: 'Design in Harbor Studio', reason: 'It writes visual copy.', actionLabel: 'Connect', actionAriaLabel: 'Connect to Design in Harbor Studio' };

    it('renders title, reason, hidden avatar and a named button that calls onAction', async () => {
      const onAction = vi.fn();
      render(<SkillSuggestions label="Suggested for" suggestions={[{ ...base, onAction }]} />);
      const list = screen.getByRole('list', { name: 'Suggested for' });
      expect(list).toBeInTheDocument();
      expect(screen.getByText('Design in Harbor Studio')).toBeInTheDocument();
      expect(screen.getByText('It writes visual copy.')).toBeInTheDocument();
      expect(screen.getByTestId('av').parentElement).toHaveAttribute('aria-hidden', 'true');
      await userEvent.click(screen.getByRole('button', { name: 'Connect to Design in Harbor Studio' }));
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('shows busy and disabled states', () => {
      render(<SkillSuggestions label="Suggested for" suggestions={[{ ...base, busy: true }, { ...base, id: 'b', disabled: true, actionAriaLabel: 'Connect to Other' }]} />);
      expect(screen.getByRole('button', { name: 'Connect to Design in Harbor Studio' })).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Connect to Other' })).toBeDisabled();
    });

    it('puts the avatar first and the title as the first line of the text column', () => {
      render(<SkillSuggestions label="Suggested for" suggestions={[base]} />);
      const row = screen.getByRole('listitem');
      expect(row.firstElementChild).toHaveClass('ds-skill__suggest-avatar');
      const text = row.querySelector('.ds-skill__suggest-text');
      expect(text?.firstElementChild).toHaveTextContent('Design in Harbor Studio');
      expect(text?.lastElementChild).toHaveTextContent('It writes visual copy.');
    });

    it('has no accessibility violations', async () => {
      const { container } = render(<SkillSuggestions label="Suggested for" suggestions={[base]} />);
      await expectNoA11yViolations(container);
    });
  });
});

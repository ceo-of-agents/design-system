import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { asked, knowsOrg, sharedWarning } from '../_internal/scheduled-story-data';
import { FactList } from './FactList';

describe('FactList', () => {
  it('is a description list under its heading, with notes in order', async () => {
    const group = { ...asked(), id: undefined };
    const { container } = render(<FactList {...group} headingLevel={4} />);
    expect(screen.getByRole('heading', { level: 4, name: 'What it is asked to do' })).toBeVisible();
    expect(container.querySelectorAll('dt')).toHaveLength(5);
    const notes = [...container.querySelectorAll('.ds-fact-list__note')].map((node) => node.textContent);
    expect(notes).toEqual(group.notes);
    await expectNoA11yViolations(container);
  });

  it('draws a list value, lines with states and links, a difference and a warning', async () => {
    const connect = vi.fn();
    const { container } = render(
      <FactList
        items={[
          { id: 'would', label: 'It would change', value: ['One', 'Two'] },
          { id: 'uses', label: 'Can use', lines: [{ id: 'd', text: 'Documents', state: 'Not connected', stateTone: 'action', action: { label: 'Connect', accessibleName: 'Connect Documents', onClick: connect } }] },
          { id: 'when', label: 'When', change: { nowLabel: 'Now', now: 'Mondays', newLabel: 'New', next: 'Weekdays' } },
          { ...knowsOrg, warning: sharedWarning },
        ]}
      />,
    );
    expect(screen.getByText('Two').closest('li')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Connect Documents' }));
    expect(connect).toHaveBeenCalledOnce();
    expect(screen.getByText('Now').tagName).toBe('DT');
    expect(screen.getByText('Weekdays').tagName).toBe('DD');
    expect(screen.getByText(sharedWarning).parentElement?.querySelector('svg')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change what it knows' })).toHaveTextContent('Change');
    expect(screen.getByRole('status')).toHaveTextContent('The whole org');
    await expectNoA11yViolations(container);
  });

  it('checkboxes report changes and respect disabled', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <FactList
        items={[{ id: 'u', label: 'Can use', lines: [
          { id: 'a', text: 'Team chat', checkbox: { checked: true, onChange } },
          { id: 'b', text: 'Mail', checkbox: { checked: true, onChange, disabled: true } },
        ] }]}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'Team chat' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mail' }));
    expect(onChange.mock.calls).toEqual([[false]]);
    await expectNoA11yViolations(container);
  });

  it('draws only notes with no rows, and nothing with neither', () => {
    const { container, rerender } = render(<FactList items={[]} notes={['Only a note']} />);
    expect(within(container).getByText('Only a note')).toBeVisible();
    expect(container.querySelector('dl')).toBeNull();
    rerender(<FactList items={[]} title="Empty" />);
    expect(container).toBeEmptyDOMElement();
  });
});

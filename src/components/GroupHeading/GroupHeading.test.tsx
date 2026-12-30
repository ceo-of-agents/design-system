import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { GroupHeading } from './GroupHeading';

describe('GroupHeading', () => {
  it('is a level 3 heading named by the title only, with the note outside it', async () => {
    const { container } = render(<GroupHeading title="Beta launch" note="Updated today" />);
    const heading = screen.getByRole('heading', { level: 3, name: 'Beta launch' });
    expect(heading).toHaveTextContent(/^Beta launch$/);
    const note = screen.getByText('Updated today');
    expect(heading).not.toContainElement(note);
    expect(note.previousElementSibling).toBe(heading);
    await expectNoA11yViolations(container);
  });

  it('takes a heading level and a heading id', () => {
    render(<GroupHeading title="Beta launch" headingLevel={2} headingId="beta" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Beta launch' })).toHaveAttribute('id', 'beta');
  });

  it('draws no note element without a note', () => {
    const { container } = render(<GroupHeading title="Beta launch" />);
    expect(container.querySelector('.ds-group-heading__note')).toBeNull();
  });

  it('passes the class, the ref and attributes to the wrapper', () => {
    const ref = createRef<HTMLDivElement>();
    render(<GroupHeading ref={ref} title="Beta launch" className="extra" data-testid="group" />);
    expect(ref.current).toBe(screen.getByTestId('group'));
    expect(ref.current).toHaveClass('ds-group-heading', 'extra');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { Disclosure } from './Disclosure';

describe('Disclosure', () => {
  it('is a native details with a summary, closed by default', () => {
    const { container } = render(<Disclosure label="Show details">The details</Disclosure>);
    const details = container.querySelector('details') as HTMLDetailsElement;
    expect(details).toHaveClass('ds-disclosure');
    expect(details.open).toBe(false);
    expect(screen.getByText('Show details').closest('summary')).toBeInTheDocument();
  });

  it('draws a 16 px chevron icon in the summary, hidden from assistive technology', () => {
    const { container } = render(<Disclosure label="Show details">Body</Disclosure>);
    const chevron = container.querySelector('summary svg');
    expect(chevron).toHaveClass('ds-icon--16', 'ds-disclosure__chevron');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
  });

  it('puts the summary in the tab order', async () => {
    const user = userEvent.setup();
    const { container } = render(<Disclosure label="Show details">Body</Disclosure>);
    await user.tab();
    expect(container.querySelector('summary')).toHaveFocus();
  });

  it('can start open', () => {
    const { container } = render(
      <Disclosure label="Show details" open>
        Body
      </Disclosure>,
    );
    expect((container.querySelector('details') as HTMLDetailsElement).open).toBe(true);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Disclosure label="Show details">Body</Disclosure>);
    await expectNoA11yViolations(container);
  });
});

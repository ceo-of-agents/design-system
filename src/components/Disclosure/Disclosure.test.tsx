import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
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

const parts = (container: HTMLElement) => ({
  details: container.querySelector('details') as HTMLDetailsElement,
  summary: container.querySelector('summary') as HTMLElement,
});

describe('Disclosure with a description', () => {
  it('without the new props it renders exactly as before', () => {
    const { container } = render(<Disclosure label="Show details">Body</Disclosure>);
    const { details, summary } = parts(container);
    expect(details.getAttributeNames()).toEqual(['class']);
    expect(details.className).toBe('ds-disclosure');
    expect(summary.getAttributeNames()).toEqual(['class']);
    expect(summary.children).toHaveLength(2);
    expect(summary.children[1]?.outerHTML).toBe('<span>Show details</span>');
  });

  it('puts the description inside the summary, after the chevron and the label', async () => {
    const { container } = render(
      <Disclosure label="Pricing page" description="From Robin">
        Body
      </Disclosure>,
    );
    const { details, summary } = parts(container);
    expect(details).toHaveClass('ds-disclosure--described');
    expect(summary.firstElementChild).toHaveClass('ds-disclosure__chevron');
    expect(screen.getByText('From Robin')).toHaveClass('ds-disclosure__description');
    expect(summary).toHaveTextContent('Pricing pageFrom Robin');
    await expectNoA11yViolations(container);
  });
});

describe('Disclosure locked', () => {
  it('does not open, stays focusable and is announced as unavailable', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Disclosure locked label="Pricing page" description="Gone">
        Body
      </Disclosure>,
    );
    const { details, summary } = parts(container);
    expect(summary).toHaveAttribute('aria-disabled', 'true');
    expect(details).toHaveClass('ds-disclosure--locked');
    await user.tab();
    expect(summary).toHaveFocus();
    await user.click(summary);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(details.open).toBe(false);
    expect(summary).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it('cancels the click that Enter and Space make on a summary', () => {
    const { container } = render(
      <Disclosure locked label="Pricing page">
        Body
      </Disclosure>,
    );
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    act(() => void parts(container).summary.dispatchEvent(click));
    expect(click.defaultPrevented).toBe(true);
  });

  it('stays open when locked while open, until closed, then does not open again (uncontrolled)', async () => {
    const user = userEvent.setup();
    const view = (locked: boolean) => (
      <Disclosure locked={locked} label="Pricing page">
        Body
      </Disclosure>
    );
    const { container, rerender } = render(view(false));
    const { details, summary } = parts(container);
    await user.click(summary);
    expect(details.open).toBe(true);
    rerender(view(true));
    expect(details.open).toBe(true);
    expect(summary).not.toHaveAttribute('aria-disabled');
    expect(summary).toHaveFocus();
    await user.click(summary);
    expect(details.open).toBe(false);
    await waitFor(() => expect(summary).toHaveAttribute('aria-disabled', 'true'));
    expect(summary).toHaveFocus();
    await user.click(summary);
    expect(details.open).toBe(false);
  });

  it('keeps working controlled, with open and onToggle', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    function Controlled({ locked }: { locked: boolean }) {
      const [open, setOpen] = useState(true);
      return (
        <Disclosure
          locked={locked}
          open={open}
          onToggle={(event) => {
            setOpen(event.currentTarget.open);
            onToggle(event.currentTarget.open);
          }}
          label="Pricing page"
        >
          Body
        </Disclosure>
      );
    }
    const { container, rerender } = render(<Controlled locked={false} />);
    const { details, summary } = parts(container);
    rerender(<Controlled locked />);
    expect(details.open).toBe(true);
    await user.click(summary);
    await waitFor(() => expect(onToggle).toHaveBeenLastCalledWith(false));
    expect(summary).toHaveAttribute('aria-disabled', 'true');
    await user.click(summary);
    expect(details.open).toBe(false);
    rerender(<Controlled locked={false} />);
    expect(summary).not.toHaveAttribute('aria-disabled');
    await user.click(summary);
    expect(details.open).toBe(true);
  });
});

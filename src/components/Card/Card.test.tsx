import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Card, InteractiveCard } from './Card';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Card', () => {
  it('is an article with a heading and its body', () => {
    render(
      <Card title="Weekly summary" actions={<button type="button">Open</button>}>
        Three items moved this week.
      </Card>,
    );
    const card = screen.getByRole('article');
    expect(card).toHaveClass('ds-card');
    expect(screen.getByRole('heading', { level: 3, name: 'Weekly summary' })).toBeInTheDocument();
    expect(screen.getByText('Three items moved this week.')).toHaveClass('ds-card__body');
  });

  it('can be a section with another heading level, soft and compact', () => {
    render(
      <Card as="section" headingLevel={2} soft compact title="Tip" aria-label="Tip card">
        Press Enter to send.
      </Card>,
    );
    const card = screen.getByRole('region', { name: 'Tip card' });
    expect(card).toHaveClass('ds-card--soft', 'ds-card--compact');
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });
});

describe('InteractiveCard', () => {
  it('is one button that toggles with aria-pressed and calls onClick', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <InteractiveCard title="Sam (Engineering)" onClick={onClick}>
        Builds and ships.
      </InteractiveCard>,
    );
    const button = screen.getByRole('button', { name: /Sam \(Engineering\)/ });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(2);
    rerender(
      <InteractiveCard title="Sam (Engineering)" selected onClick={onClick}>
        Builds and ships.
      </InteractiveCard>,
    );
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveClass('is-selected');
  });

  it('is a link with aria-current when given an href', () => {
    render(
      <InteractiveCard href="/design" title="Riley (Design)" selected>
        Brand and visuals.
      </InteractiveCard>,
    );
    const link = screen.getByRole('link', { name: /Riley \(Design\)/ });
    expect(link).toHaveAttribute('href', '/design');
    expect(link).toHaveAttribute('aria-current', 'true');
  });

  it('ignores clicks when disabled, as a button and as a link', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <>
        <InteractiveCard title="Button card" disabled onClick={onClick} />
        <InteractiveCard href="/x" title="Link card" disabled onClick={onClick} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Button card' })).toBeDisabled();
    const link = screen.getByText('Link card').closest('a')!;
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
    await user.click(screen.getByRole('button', { name: 'Button card' }));
    await user.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Card title="Static">Body</Card>
        <InteractiveCard title="Interactive" selected>
          Body
        </InteractiveCard>
        <InteractiveCard href="/x" title="Link">
          Body
        </InteractiveCard>
        <InteractiveCard title="Disabled" disabled>
          Body
        </InteractiveCard>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

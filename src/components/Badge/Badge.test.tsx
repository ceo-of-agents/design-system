import { render, screen } from '@testing-library/react';
import { Badge, Counter, Dot } from './Badge';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Badge, Counter, Dot', () => {
  it('Badge shows its text with the tone class', () => {
    render(<Badge tone="neutral">New</Badge>);
    expect(screen.getByText('New')).toHaveClass('ds-badge', 'ds-badge--neutral');
  });

  it('Counter shows the number and caps it at 99+', () => {
    const { rerender } = render(<Counter count={7} />);
    expect(screen.getByText('7')).toBeInTheDocument();
    rerender(<Counter count={120} />);
    expect(screen.getByText('99+')).toBeInTheDocument();
    rerender(<Counter count={12} max={9} />);
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('Counter draws nothing at zero', () => {
    const { container } = render(<Counter count={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('Counter reads its hidden text after the number', () => {
    render(<Counter count={3} hiddenText="waiting" />);
    expect(screen.getByText('waiting')).toHaveClass('ds-visually-hidden');
    expect(screen.getByText('3').parentElement).toHaveTextContent('3 waiting');
  });

  it('Dot is decorative without text and named with it', () => {
    const { rerender, container } = render(<Dot />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<Dot variant="status" status="danger" hiddenText="Failed" />);
    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden');
    expect(container.firstElementChild).toHaveClass('ds-dot--status', 'ds-dot--danger');
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Badge>2</Badge>
        <Counter count={5} hiddenText="waiting" />
        <Dot hiddenText="Working" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import { expectNoA11yViolations } from '../_internal/axe';
import { Logo } from './Logo';

describe('Logo', () => {
  it('is decorative without a label', () => {
    const { container } = render(<Logo />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('ds-logo', 'ds-logo--32');
  });

  it('is an image with a label', () => {
    render(<Logo label="CEO of Agents" />);
    expect(screen.getByRole('img', { name: 'CEO of Agents' })).toBeInTheDocument();
  });

  it.each([32, 40, 48, 64] as const)('maps size %i to a class', (size) => {
    const { container } = render(<Logo size={size} />);
    expect(container.querySelector('svg')).toHaveClass(`ds-logo--${size}`);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Logo size={48} label="CEO of Agents" />);
    await expectNoA11yViolations(container);
  });
});

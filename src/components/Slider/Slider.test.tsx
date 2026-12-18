import { fireEvent, render, screen } from '@testing-library/react';
import { Slider } from './Slider';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Slider', () => {
  it('is a native range named by its label, with the defaults', () => {
    render(<Slider label="Zoom" value={40} />);
    const input = screen.getByRole('slider', { name: 'Zoom' });
    expect(input).toHaveAttribute('type', 'range');
    expect(input).toHaveAttribute('min', '0');
    expect(input).toHaveAttribute('max', '100');
    expect(input).toHaveAttribute('step', '1');
    expect(input).toHaveValue('40');
  });

  it('maps valueText to aria-valuetext', () => {
    render(<Slider label="Zoom" value={1.5} min={1} max={3} step={0.1} valueText="1.5x" />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '1.5x');
  });

  it('reports the new value as a number', () => {
    const onChange = vi.fn();
    render(<Slider label="Zoom" value={10} onChange={onChange} />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '25' } });
    expect(onChange).toHaveBeenCalledWith(25);
  });

  it('can be disabled, takes an id and a class', () => {
    render(<Slider label="Zoom" value={10} disabled id="zoom" className="x" />);
    const input = screen.getByRole('slider');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('id', 'zoom');
    expect(input).toHaveClass('ds-slider', 'x');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Slider label="Zoom" value={10} />);
    await expectNoA11yViolations(container);
  });
});

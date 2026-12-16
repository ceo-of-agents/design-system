import { render, screen } from '@testing-library/react';
import { ProgressBar } from './ProgressBar';
import { expectNoA11yViolations } from '../_internal/axe';

describe('ProgressBar', () => {
  it('exposes the value, min and max', () => {
    render(<ProgressBar label="Uploading report.pdf" value={40} />);
    const bar = screen.getByRole('progressbar', { name: 'Uploading report.pdf' });
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar.style.getPropertyValue('--_value')).toBe('40%');
  });

  it('clamps the value and honours max', () => {
    render(<ProgressBar label="Steps" value={9} max={4} />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '4');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
  });

  it('has no indeterminate form: it always reports a value', () => {
    render(<ProgressBar label="Working" value={0} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('progressbar')).not.toHaveClass('ds-progress--indeterminate');
  });

  it('drain marks the undo window', () => {
    render(<ProgressBar label="Undo" value={100} drain />);
    expect(screen.getByRole('progressbar')).toHaveClass('ds-progress--drain');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<ProgressBar label="Uploading" value={10} />);
    await expectNoA11yViolations(container);
  });
});

import { render, screen } from '@testing-library/react';
import { ShortcutHint } from './ShortcutHint';
import { expectNoA11yViolations } from '../_internal/axe';

describe('ShortcutHint', () => {
  it('is plain text, not a keycap', () => {
    const { container } = render(<ShortcutHint>Cmd K</ShortcutHint>);
    expect(screen.getByText('Cmd K')).toHaveClass('ds-shortcut-hint');
    expect(container.querySelector('kbd')).toBeNull();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<ShortcutHint>Cmd K</ShortcutHint>);
    await expectNoA11yViolations(container);
  });
});

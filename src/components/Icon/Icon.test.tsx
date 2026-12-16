import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { Icon } from './Icon';
import { iconNames, icons } from './icons';

const sprite = readFileSync(join(__dirname, '../../icons/icons.svg'), 'utf8');

describe('Icon', () => {
  it('is hidden from assistive technology without a label', () => {
    const { container } = render(<Icon name="search" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
  });

  it('becomes an image with a label', () => {
    render(<Icon name="search" label="Search" />);
    expect(screen.getByRole('img', { name: 'Search' })).toBeInTheDocument();
  });

  it('maps size to a class', () => {
    const { container } = render(<Icon name="check" size={12} />);
    expect(container.querySelector('svg')).toHaveClass('ds-icon', 'ds-icon--12');
  });

  it('keeps the typed map in sync with the sprite', () => {
    const symbols = [...sprite.matchAll(/<symbol id="i-([\w-]+)"[^>]*>(.*?)<\/symbol>/g)];
    expect(symbols.map((m) => m[1])).toEqual(iconNames);
    for (const [, name, inner] of symbols) expect(icons[name as keyof typeof icons], name).toBe(inner);
  });

  it('includes the icons the form controls need', () => {
    for (const n of ['chevron-down', 'search', 'close', 'check', 'minus']) expect(iconNames).toContain(n);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Icon name="close" label="Close" />);
    await expectNoA11yViolations(container);
  });
});

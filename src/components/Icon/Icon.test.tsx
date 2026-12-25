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

  it('draws read-ticks on a 16 x 10 grid with the read tick as a second path', () => {
    const { container } = render(<Icon name="read-ticks" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 16 10');
    expect(svg).toHaveClass('ds-icon--ticks');
    expect(svg?.querySelectorAll('path')).toHaveLength(2);
    expect(svg?.querySelector('path')).toHaveAttribute('d', 'M1.5 5.5 4.5 8.5 10 1.5');
    expect(svg?.querySelector('.ds-icon__tick-read')).toHaveAttribute('d', 'M6.5 7.5 7.5 8.5 13 1.5');
  });

  it('holds the icons of the kinds of work, the same in the map and the sprite', () => {
    for (const name of ['pencil', 'glasses', 'hat-glasses', 'briefcase'] as const) {
      expect(sprite).toContain(`<symbol id="i-${name}" `);
      expect(sprite).toContain(`>${icons[name]}</symbol>`);
    }
  });

  it('includes the icons the form controls need', () => {
    for (const n of ['chevron-down', 'search', 'close', 'check', 'minus']) expect(iconNames).toContain(n);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Icon name="close" label="Close" />);
    await expectNoA11yViolations(container);
  });
});

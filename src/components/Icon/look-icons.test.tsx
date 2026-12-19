import { render } from '@testing-library/react';
import { LookIcon } from './LookIcon';
import { lookIconNames, lookIconSuggested, searchLookIcons } from './look-icons';

describe('look icons', () => {
  it('holds the whole set, without spark glyphs', () => {
    expect(lookIconNames.length).toBe(2047);
    expect(new Set(lookIconNames).size).toBe(lookIconNames.length);
    for (const name of lookIconNames) expect(name.split('-').some((part) => ['star', 'stars', 'sparkle', 'sparkles', 'asterisk'].includes(part))).toBe(false);
    for (const name of lookIconSuggested) expect(lookIconNames).toContain(name);
  });

  it('draws an icon on the 24 grid, decorative unless it has a label', () => {
    const { container, rerender } = render(<LookIcon name="wrench" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('ds-icon', 'ds-icon--20');
    expect(svg.querySelector('path')).not.toBeNull();
    rerender(<LookIcon name="wrench" label="Tools" size={16} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-label', 'Tools');
  });

  it('searches by name parts and by meaning', () => {
    expect(searchLookIcons('')).toHaveLength(lookIconNames.length);
    expect(searchLookIcons('wrench')[0]).toBe('wrench');
    expect(searchLookIcons('legal').slice(0, 3)).toEqual(['scale', 'gavel', 'landmark']);
    expect(searchLookIcons('arrow up').every((n) => n.includes('arrow') && n.includes('up'))).toBe(true);
    expect(searchLookIcons('zzzzqq')).toEqual([]);
  });
});

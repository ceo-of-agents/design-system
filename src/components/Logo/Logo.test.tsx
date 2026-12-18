import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

// One logo source: the component draws exactly what assets/logo-mark.svg and assets/logo-tile.svg draw.
describe('Logo matches the brand assets', () => {
  const asset = (name: string) => readFileSync(join(__dirname, '../../../assets', name), 'utf8');
  const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1];
  const shapes = (markup: string) =>
    [...markup.matchAll(/<(path|circle)\b[^>]*>/g)].map((m) => {
      const tag = m[0];
      return m[1] === 'path' ? `path ${attr(tag, 'd')}` : `circle ${attr(tag, 'cx')} ${attr(tag, 'cy')} ${attr(tag, 'r')} ${attr(tag, 'fill') ?? ''}`.trim();
    });
  const hexes = (markup: string) => [...new Set((markup.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((h) => h.toUpperCase()))].sort();
  const component = () => render(<Logo />).container.querySelector('svg') as SVGSVGElement;

  it('draws the same paths and circles, in order, as logo-mark.svg', () => {
    expect(shapes(component().innerHTML)).toEqual(shapes(asset('logo-mark.svg')));
  });

  it('uses the same viewBox and brand colours as logo-mark.svg', () => {
    expect(component().getAttribute('viewBox')).toBe(attr(asset('logo-mark.svg'), 'viewBox'));
    expect(hexes(component().outerHTML)).toEqual(hexes(asset('logo-mark.svg')));
  });

  it('logo-tile.svg holds the same drawing on its tile', () => {
    const tile = asset('logo-tile.svg');
    expect(shapes(tile.slice(tile.indexOf('<svg x=')))).toEqual(shapes(asset('logo-mark.svg')));
    expect(hexes(tile)).toEqual([...hexes(asset('logo-mark.svg')), '#0F172A'].sort());
  });
});

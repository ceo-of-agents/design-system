import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { OrgRail, orgTileName } from './OrgRail';
import type { RailOrg } from './OrgRail';

const orgs: RailOrg[] = [
  { id: 'acme', name: 'Acme', active: true, waiting: 3, working: 2 },
  { id: 'northwind', name: 'Northwind', needsInput: 1, hasIcon: true },
  { id: 'umbrella', name: 'Umbrella', unavailable: true },
];

describe('OrgRail', () => {
  it('draws a labelled nav with a list and one button per org', () => {
    render(<OrgRail orgs={orgs} />);
    expect(screen.getByRole('navigation', { name: 'My orgs' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'My orgs' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Acme. 3 waiting on you. 2 tasks working' })).toHaveAttribute('aria-current', 'true');
  });

  it('puts every state in the accessible name', () => {
    expect(orgTileName(orgs[1]!)).toBe('Northwind. Needs your input: 1 item');
    expect(orgTileName(orgs[2]!)).toBe('Umbrella. (folder not available)');
  });

  it('draws the Logo component at size 32 as the app mark', () => {
    const { container } = render(<OrgRail orgs={orgs} />);
    expect(container.querySelector('.ds-org-rail__identity svg.ds-logo.ds-logo--32')).not.toBeNull();
  });

  it('selects an available org and ignores an unavailable one', async () => {
    const onSelectOrg = vi.fn();
    render(<OrgRail orgs={orgs} onSelectOrg={onSelectOrg} />);
    await userEvent.click(screen.getByRole('button', { name: /^Northwind/ }));
    expect(onSelectOrg).toHaveBeenCalledWith('northwind');
    const gone = screen.getByRole('button', { name: /^Umbrella/ });
    expect(gone).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(gone);
    expect(onSelectOrg).toHaveBeenCalledTimes(1);
  });

  it('offers Remove icon only when the org has an icon', async () => {
    render(<OrgRail orgs={orgs} />);
    await userEvent.pointer({ keys: '[MouseRight]', target: screen.getByRole('button', { name: /^Acme/ }) });
    expect(await screen.findByRole('menuitem', { name: 'Set icon…' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Remove icon' })).toBeNull();
  });

  it('opens the context menu with Shift+F10 and closes it with Escape', async () => {
    const onRemoveIcon = vi.fn();
    render(<OrgRail orgs={orgs} onRemoveIcon={onRemoveIcon} />);
    screen.getByRole('button', { name: /^Northwind/ }).focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(await screen.findByRole('menuitem', { name: 'Remove icon' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Remove icon' })).toBeNull());
  });

  it('opens the add menu with two items', async () => {
    const onCreateOrg = vi.fn();
    render(<OrgRail orgs={orgs} onCreateOrg={onCreateOrg} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add an org' }));
    expect(screen.getByRole('menuitem', { name: /Open an existing org/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: /Create a new org/ }));
    expect(onCreateOrg).toHaveBeenCalled();
  });

  it('shows the Skills state and count in its name and pressed state', () => {
    render(<OrgRail orgs={orgs} skillsOpen skillsAttention={2} />);
    expect(screen.getByRole('button', { name: 'Skills: 2 need you' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('disables About and Settings with no org open', () => {
    render(<OrgRail orgs={[]} noOrgOpen />);
    expect(screen.getByRole('button', { name: 'ceo-of-agents, about this app' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeDisabled();
  });

  it('has no axe violations', async () => {
    const { container } = render(<OrgRail orgs={orgs} />);
    await expectNoA11yViolations(container);
  });
});

describe('OrgRail app mark size (stylesheet contract)', () => {
  const css = readFileSync(join(__dirname, 'OrgRail.css'), 'utf8');
  it('draws the logo at exactly size.logo.mark (32) and never lets it shrink', () => {
    expect(css).toMatch(/\.ds-org-rail__identity \.ds-logo\s*\{[^}]*flex:\s*none[^}]*width:\s*var\(--size-logo-mark\)[^}]*height:\s*var\(--size-logo-mark\)/);
  });
  it('keeps the foot gap between the app mark and the settings button at space.4', () => {
    expect(css).toMatch(/\.ds-org-rail__foot\s*\{[^}]*gap:\s*var\(--space-4\)/);
  });

  describe('edge fades', () => {
    const sizes = (scrollHeight: number, clientHeight: number, scrollTop = 0) => {
      vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
      vi.spyOn(HTMLElement.prototype, 'scrollTop', 'get').mockReturnValue(scrollTop);
    };
    afterEach(() => vi.restoreAllMocks());
    const list = () => screen.getByRole('list', { name: 'My orgs' });

    it('has no fade when the list fits', () => {
      sizes(200, 400);
      render(<OrgRail orgs={orgs} />);
      expect(list()).not.toHaveAttribute('data-overflowing');
      expect(list()).not.toHaveAttribute('data-fade-top');
      expect(list()).not.toHaveAttribute('data-fade-bottom');
    });

    it('fades the bottom only, at the top of an overflowing list', () => {
      sizes(900, 400, 0);
      render(<OrgRail orgs={orgs} />);
      expect(list()).toHaveAttribute('data-overflowing', 'true');
      expect(list()).toHaveAttribute('data-fade-bottom', 'true');
      expect(list()).not.toHaveAttribute('data-fade-top');
    });

    it('fades both sides in the middle and the top only when scrolled to the end', () => {
      sizes(900, 400, 100);
      render(<OrgRail orgs={orgs} />);
      expect(list()).toHaveAttribute('data-fade-top', 'true');
      expect(list()).toHaveAttribute('data-fade-bottom', 'true');
      sizes(900, 400, 500);
      fireEvent.scroll(list());
      expect(list()).toHaveAttribute('data-fade-top', 'true');
      expect(list()).not.toHaveAttribute('data-fade-bottom');
    });

    it('follows the list when orgs are added', () => {
      sizes(200, 400);
      const { rerender } = render(<OrgRail orgs={orgs} />);
      expect(list()).not.toHaveAttribute('data-overflowing');
      sizes(900, 400);
      rerender(<OrgRail orgs={[...orgs, { id: 'x', name: 'Extra' }]} />);
      expect(list()).toHaveAttribute('data-overflowing', 'true');
    });
  });
});

describe('OrgRail active marker', () => {
  const css = readFileSync(join(__dirname, 'OrgRail.css'), 'utf8');
  const marker = /\.ds-org-rail__orgs::before\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('does not animate on first paint, only once settled', async () => {
    expect(css).toMatch(/\.ds-org-rail__orgs:not\(\[data-settled\]\)::before \{ transition: none; \}/);
    render(<OrgRail orgs={[{ id: 'a', name: 'Acme', active: true }]} />);
    const list = screen.getByRole('list', { name: 'My orgs' });
    expect(list).not.toHaveAttribute('data-settled');
    await waitFor(() => expect(list).toHaveAttribute('data-settled', 'true'));
  });

  it('sits on the list at the active tile index and follows the selection', () => {
    const three: RailOrg[] = [{ id: 'a', name: 'Acme' }, { id: 'b', name: 'Northwind' }, { id: 'c', name: 'Globex' }];
    const { rerender } = render(<OrgRail orgs={three.map((o) => ({ ...o, active: o.id === 'a' }))} />);
    const list = screen.getByRole('list', { name: 'My orgs' });
    expect(list.style.getPropertyValue('--_active-index')).toBe('0');
    expect(list).toHaveAttribute('data-has-active');
    rerender(<OrgRail orgs={three.map((o) => ({ ...o, active: o.id === 'c' }))} />);
    expect(list.style.getPropertyValue('--_active-index')).toBe('2');
    rerender(<OrgRail orgs={three} />);
    expect(list).not.toHaveAttribute('data-has-active');
  });

  it('slides with motion tokens on the 48 px tile pitch, from tokens only, and is instant under reduced motion', () => {
    expect(marker).toContain('transform var(--motion-duration-fold) var(--motion-easing-whip)');
    expect(marker).toContain('var(--_active-index, 0) * (var(--size-avatar-40) + 2 * var(--space-4))');
    expect(marker).not.toMatch(/\d+px/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*\.ds-org-rail__orgs::before \{ transition: none; \}/);
  });

  it('draws one bar: the tile bar is off inside the rail, and nothing is measured for it', () => {
    expect(css).toContain('.ds-org-rail .ds-org-tile--active::before { content: none; }');
    const source = readFileSync(join(__dirname, 'OrgRail.tsx'), 'utf8');
    expect(source).not.toMatch(/getBoundingClientRect|offsetTop/);
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { Avatar, customGlyph } from './Avatar';
import { OrgTile } from './OrgTile';
import { lookNames } from '../../looks';
import { readSrc, rule } from '../../../test/css-helpers';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Avatar', () => {
  it('is an image named by the name, with initials', () => {
    render(<Avatar name="Ada Park" />);
    const avatar = screen.getByRole('img', { name: 'Ada Park' });
    expect(avatar).toHaveTextContent('AP');
    expect(avatar).toHaveClass('ds-avatar--person', 'ds-avatar--24');
  });

  it('the chief of staff is an ink circle kind, not a colour prop', () => {
    render(<Avatar kind="cos" name="Sam Lee" />);
    expect(screen.getByRole('img', { name: 'Sam Lee' })).toHaveClass('ds-avatar--cos');
  });

  it('a person or chief of staff avatar is never drawn at 16: it is 20 and shows its picture', () => {
    const { container, rerender } = render(<Avatar kind="cos" size={16} name="Sam Lee" src="https://example.com/a.png" />);
    const avatar = screen.getByRole('img', { name: 'Sam Lee' });
    expect(avatar).toHaveClass('ds-avatar--cos', 'ds-avatar--20');
    expect(avatar).not.toHaveClass('ds-avatar--16');
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/a.png');
    rerender(<Avatar kind="person" size={16} name="Ada Park" />);
    expect(screen.getByRole('img', { name: 'Ada Park' })).toHaveClass('ds-avatar--20');
  });

  it('size 16 stays for a department: one initial, never a picture', () => {
    render(<Avatar kind="department" size={16} name="Support" src="https://example.com/a.png" />);
    const avatar = screen.getByRole('img', { name: 'Support' });
    expect(avatar).toHaveClass('ds-avatar--16');
    expect(avatar).toHaveTextContent('S');
    expect(avatar.querySelector('img')).toBeNull();
  });

  it('falls back to the letter when the picture fails to load', () => {
    const { container } = render(<Avatar kind="cos" size={24} name="Sam Lee" src="https://example.com/missing.png" />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'Sam Lee' })).toHaveTextContent('SL');
  });

  it('size 16 draws a department icon at 12 px', () => {
    render(<Avatar kind="department" size={16} icon="chat" name="Support" />);
    expect(screen.getByRole('img', { name: 'Support' }).querySelector('svg')).toHaveClass('ds-icon--12');
  });

  it('a department wears a look class, one per look', () => {
    for (const look of lookNames) {
      const { unmount } = render(<Avatar kind="department" look={look} name={`Dept ${look}`} />);
      expect(screen.getByRole('img', { name: `Dept ${look}` })).toHaveClass(`ds-avatar--look-${look}`);
      unmount();
    }
  });

  it('look does not apply to an org tile, and a person keeps its default look when none is given', () => {
    const { rerender } = render(<Avatar kind="org" look="blue" name="Ada Park" />);
    expect(screen.getByRole('img')).not.toHaveClass('ds-avatar--look-blue');
    rerender(<Avatar kind="person" name="Ada Park" />);
    expect(screen.getByRole('img').className).not.toMatch(/ds-avatar--look-/);
    rerender(<Avatar kind="cos" name="Sam Lee" />);
    expect(screen.getByRole('img').className).not.toMatch(/ds-avatar--look-/);
  });

  it('the CEO and chief of staff kinds take a look or a custom colour when one is given', () => {
    const { rerender } = render(<Avatar kind="cos" look="blue" name="Sam Lee" />);
    expect(screen.getByRole('img')).toHaveClass('ds-avatar--look-blue');
    rerender(<Avatar kind="person" color="#336699" name="Ada Park" />);
    expect(screen.getByRole('img')).toHaveClass('ds-avatar--custom');
    expect(screen.getByRole('img').style.background).not.toBe('');
    rerender(<Avatar kind="cos" color="#336699" icon="chat" name="Sam Lee" />);
    expect(screen.getByRole('img').querySelector('svg')).not.toBeNull();
  });

  it('a custom colour is drawn as given with an ink or paper glyph chosen by contrast', () => {
    expect(customGlyph('#F5D0A9')).toBe('ink');
    expect(customGlyph('#1F4D3A')).toBe('paper');
    const { rerender } = render(<Avatar kind="department" color="#F5D0A9" name="Sales" />);
    const light = screen.getByRole('img', { name: 'Sales' });
    expect(light).toHaveClass('ds-avatar--custom');
    expect(light.style.background).toBe('rgb(245, 208, 169)');
    expect(light.style.color).toBe('var(--color-look-custom-glyph-ink)');
    rerender(<Avatar kind="department" color="#1F4D3A" name="Sales" />);
    expect(screen.getByRole('img', { name: 'Sales' }).style.color).toBe('var(--color-look-custom-glyph-paper)');
  });

  it('ignores an invalid custom colour and falls back to the look', () => {
    render(<Avatar kind="department" color="violet" look="plum" name="Sales" />);
    const avatar = screen.getByRole('img', { name: 'Sales' });
    expect(avatar).toHaveClass('ds-avatar--look-plum');
    expect(avatar.getAttribute('style')).toBeNull();
  });

  it('draws the picture, and falls back to initials when it fails', () => {
    const { container } = render(<Avatar name="Ada Park" src="/ada.png" />);
    const image = container.querySelector('img')!;
    expect(image).toHaveAttribute('src', '/ada.png');
    expect(image).toHaveAttribute('alt', '');
    fireEvent.error(image);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'Ada Park' })).toHaveTextContent('AP');
  });

  it('a picture wins over an icon, and an icon wins over initials', () => {
    const { container, rerender } = render(<Avatar kind="department" name="Support" icon="chat" src="/s.png" />);
    // The picture is laid over the icon; the icon shows while it loads (hidden until the load event).
    const img = container.querySelector('img')!;
    expect(img).not.toBeNull();
    expect(img).toHaveClass('ds-avatar__image--pending');
    expect(container.querySelector('svg')).not.toBeNull();
    fireEvent.load(img);
    expect(img).not.toHaveClass('ds-avatar__image--pending');
    fireEvent.error(img);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
    rerender(<Avatar kind="department" name="Support" icon="chat" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('img', { name: 'Support' })).not.toHaveTextContent('SU');
  });

  it('icons are 12 px up to size 24 and 16 above', () => {
    const { container, rerender } = render(<Avatar kind="department" name="Support" icon="chat" size={24} />);
    expect(container.querySelector('svg')).toHaveClass('ds-icon--12');
    rerender(<Avatar kind="department" name="Support" icon="chat" size={28} />);
    expect(container.querySelector('svg')).toHaveClass('ds-icon--16');
  });

  it('icons are 40 px at size 96', () => {
    const { container, rerender } = render(<Avatar kind="department" name="Support" icon="chat" size={96} />);
    expect(container.querySelector('svg')).toHaveClass('ds-avatar__icon--96');
    for (const size of [20, 24, 28, 40] as const) {
      rerender(<Avatar kind="department" name="Support" icon="chat" size={size} />);
      expect(container.querySelector('svg')).not.toHaveClass('ds-avatar__icon--96');
    }
    rerender(<Avatar kind="department" name="Support" icon="chat" size={40} />);
    expect(container.querySelector('svg')).toHaveClass('ds-icon--16');
  });

  it('a picture wins over iconNode, which shows while it loads or when it fails', () => {
    const { container } = render(<Avatar kind="department" name="Support" iconNode={<b data-testid="mine" />} src="/s.png" />);
    const img = container.querySelector('img')!;
    expect(img).toHaveClass('ds-avatar__image--pending');
    expect(screen.getByTestId('mine')).toBeInTheDocument();
    fireEvent.error(img);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('mine')).toBeInTheDocument();
  });

  it('at sizes 20 and below only one uppercased initial shows, never two cut-off letters', () => {
    const { rerender } = render(<Avatar kind="department" size={20} name="ada park" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^A$/);
    rerender(<Avatar kind="department" size={16} name="ada park" initials="xy" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^X$/);
    rerender(<Avatar kind="cos" size={20} name="Sam Lee" initials="SL" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^S$/);
    rerender(<Avatar kind="department" size={28} name="ada park" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^ap$/);
  });

  it('derived initials keep the case typed', () => {
    const { rerender } = render(<Avatar name="ada park" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^ap$/);
    rerender(<Avatar name="Ada de Vries" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^AV$/);
    rerender(<Avatar name="ada" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^a$/);
    rerender(<Avatar name="ada park" initials="Xy" />);
    expect(screen.getByRole('img')).toHaveTextContent(/^Xy$/);
  });

  it('decorative hides it beside a visible name', () => {
    const { container } = render(<Avatar name="Ada Park" decorative />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Avatar name="Ada Park" />
        <Avatar kind="department" look="lime" name="Design" size={40} />
        <Avatar kind="org" size={40} name="Studio" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('Avatar look kinds and drag', () => {
  it('picture: draws the image, never draggable, with no-drag CSS', () => {
    const { container } = render(<Avatar kind="org" name="Acme" src="/acme.png" />);
    expect(container.querySelector('img')).toHaveAttribute('draggable', 'false');
    const css = readSrc('components/Avatar/Avatar.css');
    expect(rule(css, '.ds-avatar__image')).toContain('-webkit-user-drag: none');
    expect(rule(css, '.ds-avatar__image')).toContain('user-select: none');
    expect(rule(css, '.ds-avatar')).toContain('user-select: none');
  });

  it('icon on a colour: a custom hex colour carries the chosen icon and no initials', () => {
    const { container } = render(<Avatar kind="department" name="Sales" icon="chat" color="#1F4D3A" />);
    const avatar = screen.getByRole('img', { name: 'Sales' });
    expect(avatar.style.background).toBe('rgb(31, 77, 58)');
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(avatar).not.toHaveTextContent('SA');
  });

  it('initials: no picture and no icon draw the initials', () => {
    const { container } = render(<Avatar kind="department" name="Sales Team" look="blue" />);
    expect(screen.getByRole('img', { name: 'Sales Team' })).toHaveTextContent('ST');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('OrgTile', () => {
  it('is a button named by its label, with aria-current only when active', () => {
    const { rerender } = render(<OrgTile name="Harbor Studio" label="Harbor Studio, 4 waiting on you" count={4} />);
    const tile = screen.getByRole('button', { name: 'Harbor Studio, 4 waiting on you' });
    expect(tile).not.toHaveAttribute('aria-current');
    rerender(<OrgTile name="Harbor Studio" label="Harbor Studio, 4 waiting on you" count={4} active />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button')).toHaveClass('ds-org-tile--active');
  });

  it('defaults its name to the org name and draws no badge at zero', () => {
    const { container } = render(<OrgTile name="Harbor Studio" />);
    expect(screen.getByRole('button', { name: 'Harbor Studio' })).toBeInTheDocument();
    expect(container.querySelector('.ds-badge')).toBeNull();
    expect(container.querySelector('.ds-dot')).toBeNull();
  });

  it('shows a ringed badge and a ringed live dot', () => {
    const { container } = render(<OrgTile name="Harbor Studio" count={3} busy />);
    expect(container.querySelector('.ds-badge--ring')).not.toBeNull();
    expect(container.querySelector('.ds-dot--ring')).not.toBeNull();
  });

  it('the add tile has a plus and no initials', () => {
    const { container } = render(<OrgTile name="Add organisation" add />);
    expect(container.querySelector('.ds-org-tile__plus')).not.toBeNull();
    expect(container.querySelector('.ds-avatar')).toBeNull();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<OrgTile name="Harbor Studio" label="Harbor Studio, 2 waiting on you" count={2} busy active />);
    await expectNoA11yViolations(container);
  });
});

describe('Avatar optional props (#43)', () => {
  it('draws an iconNode instead of initials', () => {
    render(<Avatar kind="department" name="Sam" iconNode={<svg data-testid="own-icon" />} />);
    expect(screen.getByTestId('own-icon')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sam' })).not.toHaveTextContent('S');
  });

  it('becomes a button with onClick and label, and stays a span without a label', () => {
    const onClick = vi.fn();
    const { rerender } = render(<Avatar name="Sam" onClick={onClick} label="Open Sam" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Sam' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('img')).toBeNull();
    rerender(<Avatar name="Sam" onClick={onClick} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('img', { name: 'Sam' })).toBeInTheDocument();
  });

  it('has no accessibility violations as a button', async () => {
    const { container } = render(<Avatar name="Sam" onClick={() => undefined} label="Open Sam" />);
    await expectNoA11yViolations(container);
  });

  it('a problem draws a warning dot and a tooltip, and is the avatar\'s description', () => {
    const { container } = render(<Avatar kind="department" name="Support" problem="The colour is not valid" />);
    expect(container.querySelector('.ds-avatar__problem')).not.toBeNull();
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(tip).toHaveTextContent('The colour is not valid');
    expect(screen.getByRole('img', { name: 'Support' })).toHaveAttribute('aria-describedby', tip.id);
  });

  it('without a problem there is no dot and no tooltip', () => {
    const { container } = render(<Avatar kind="department" name="Support" />);
    expect(container.querySelector('.ds-avatar__problem')).toBeNull();
    expect(screen.queryByRole('tooltip', { hidden: true })).toBeNull();
  });
});

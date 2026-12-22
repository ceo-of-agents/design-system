import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Menu } from '../Menu/Menu';
import { OrgRail } from '../OrgRail/OrgRail';
import { Popover } from '../Popover/Popover';
import { Tooltip } from './Tooltip';

const items = [
  { id: 'chat', label: 'Open chat' },
  { id: 'skills', label: 'Skills' },
];
const wait = () => act(() => vi.advanceTimersByTime(1000));
const tip = (text: string) => screen.queryByText(text)?.closest('[role="tooltip"]:not([hidden])') ?? null;

/** A card with a tooltip and a menu button inside it, as a node of the org chart. */
function Card() {
  return (
    <Tooltip content="About Sam" delay={10}>
      <div tabIndex={0} data-testid="card">
        <Menu label="Sam" items={items} trigger={<button type="button">More</button>} />
      </div>
    </Tooltip>
  );
}

/** A tooltip around a context menu, as a skill pill of the org chart. */
function Pill() {
  return (
    <Tooltip content="About the skill" delay={10}>
      <Menu contextMenu label="Skill" items={items} trigger={<button type="button">skill</button>} />
    </Tooltip>
  );
}

/** A trigger that holds its own tooltip, as a tile of the org rail. */
const Trigger = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Trigger(props, ref) {
  return (
    <Tooltip content="About the org" delay={10}>
      <button {...props} ref={ref} type="button">
        tile
      </button>
    </Tooltip>
  );
});

describe('Tooltip and an open menu or popover', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('closes when a menu inside its anchor opens, and does not open while it is open, by hover or focus', () => {
    render(<Card />);
    fireEvent.mouseEnter(screen.getByTestId('card').parentElement!);
    wait();
    expect(tip('About Sam')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(tip('About Sam')).toBeNull();
    wait();
    expect(tip('About Sam')).toBeNull();
    const item = screen.getByRole('menuitem', { name: 'Skills' });
    fireEvent.mouseLeave(screen.getByTestId('card').parentElement!);
    fireEvent.mouseOver(item);
    act(() => item.focus());
    wait();
    expect(tip('About Sam')).toBeNull();
  });

  it('a context menu: no tooltip while open, none when focus comes back, again on a new hover', () => {
    render(<Pill />);
    const pill = screen.getByRole('button', { name: 'skill' });
    fireEvent.mouseEnter(pill.parentElement!);
    fireEvent.contextMenu(pill);
    wait();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(tip('About the skill')).toBeNull();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Open chat' }));
    expect(pill).toHaveFocus();
    wait();
    expect(tip('About the skill')).toBeNull();
    fireEvent.mouseLeave(pill.parentElement!);
    fireEvent.mouseEnter(pill.parentElement!);
    wait();
    expect(tip('About the skill')).not.toBeNull();
  });

  it('keyboard: none after Escape, and again when focus leaves and returns', () => {
    render(
      <>
        <Pill />
        <button type="button">next</button>
      </>,
    );
    const pill = screen.getByRole('button', { name: 'skill' });
    act(() => pill.focus());
    fireEvent.keyDown(pill, { key: 'F10', shiftKey: true });
    wait();
    expect(tip('About the skill')).toBeNull();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Open chat' }), { key: 'Escape' });
    expect(pill).toHaveFocus();
    wait();
    expect(tip('About the skill')).toBeNull();
    act(() => screen.getByRole('button', { name: 'next' }).focus());
    act(() => pill.focus());
    wait();
    expect(tip('About the skill')).not.toBeNull();
  });

  it('the tooltip of a trigger is held while that trigger has its menu open', () => {
    render(<Menu contextMenu label="Org" items={items} trigger={<Trigger />} />);
    const tile = screen.getByRole('button', { name: 'tile' });
    fireEvent.mouseEnter(tile.parentElement!);
    wait();
    expect(tip('About the org')).not.toBeNull();
    fireEvent.contextMenu(tile);
    expect(tip('About the org')).toBeNull();
    fireEvent.mouseLeave(tile.parentElement!);
    fireEvent.mouseEnter(tile.parentElement!);
    wait();
    expect(tip('About the org')).toBeNull();
  });

  it('is held by a popover too, and tooltips of controls inside it still work', () => {
    render(
      <Tooltip content="About health" delay={10}>
        <span>
          <Popover
            label="Health"
            title="Health"
            trigger={<button type="button">state</button>}
            actions={
              <Tooltip content="Runs the check again" delay={10}>
                <button type="button">Check</button>
              </Tooltip>
            }
          />
        </span>
      </Tooltip>,
    );
    const trigger = screen.getByRole('button', { name: 'state' });
    fireEvent.click(trigger);
    wait();
    // The popover moved focus to its action: the inner tooltip shows, the outer one does not.
    expect(tip('Runs the check again')).not.toBeNull();
    expect(tip('About health')).toBeNull();
    fireEvent.click(trigger);
    wait();
    expect(tip('About health')).toBeNull();
  });

  it('OrgRail: Escape in the add menu gives focus back to the add tile, with no tooltip', () => {
    render(<OrgRail orgs={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add an org' }));
    wait();
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Create a new org/ }), { key: 'Escape' });
    wait();
    expect(screen.getByRole('button', { name: 'Add an org' })).toHaveFocus();
    expect(tip('Add an org')).toBeNull();
  });
});

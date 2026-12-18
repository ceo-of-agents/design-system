import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../Button/Button';
import { expectNoA11yViolations } from '../_internal/axe';
import { Menu } from './Menu';
import type { MenuEntry } from './Menu';

const onSelect = vi.fn();
const items: MenuEntry[] = [
  { id: 'new', label: 'Create a new org', icon: 'plus', onSelect },
  { id: 'open', label: 'Open chat', description: 'Opens the chat in a new tab.', onSelect },
  { id: 'archive', label: 'Archive', disabled: true, onSelect },
  { id: 'rename', label: 'Rename', onSelect },
  { separator: true },
  { id: 'close', label: 'Close Nora’s chat', danger: true, onSelect },
];

function setup(props: Partial<React.ComponentProps<typeof Menu>> = {}) {
  return render(
    <div>
      <button type="button">Before</button>
      <Menu label="Add org" items={items} trigger={<Button>Add</Button>} {...props} />
      <button type="button">After</button>
    </div>,
  );
}
const menu = () => screen.queryByRole('menu');
const focusedLabel = () => document.activeElement?.textContent;

beforeEach(() => onSelect.mockClear());

describe('Menu trigger and opening', () => {
  it('sets the trigger ARIA and opens on click', async () => {
    const user = userEvent.setup();
    setup();
    const trigger = screen.getByRole('button', { name: 'Add' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(menu()).not.toBeInTheDocument();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(menu()).toHaveAccessibleName('Add org');
    expect(trigger).toHaveAttribute('aria-controls', menu()!.id);
    expect(screen.getAllByRole('menuitem')).toHaveLength(5);
  });

  it.each([['{Enter}'], [' '], ['{ArrowDown}']])('opens with %j and focuses the first item', async (key) => {
    const user = userEvent.setup();
    setup();
    screen.getByRole('button', { name: 'Add' }).focus();
    await user.keyboard(key);
    expect(menu()).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Create a new org' })).toHaveFocus();
  });

  it('never opens on hover', async () => {
    const user = userEvent.setup();
    setup();
    await user.hover(screen.getByRole('button', { name: 'Add' }));
    expect(menu()).not.toBeInTheDocument();
  });

  it('can be controlled', async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    setup({ open: false, onOpenChange });
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(menu()).not.toBeInTheDocument();
  });
});

describe('Menu keyboard', () => {
  async function open() {
    const user = userEvent.setup();
    setup();
    screen.getByRole('button', { name: 'Add' }).focus();
    await user.keyboard('{Enter}');
    return user;
  }

  it('moves with Up, Down, Home and End, wraps, and skips disabled items', async () => {
    const user = await open();
    await user.keyboard('{ArrowDown}');
    expect(focusedLabel()).toContain('Open chat');
    await user.keyboard('{ArrowDown}');
    expect(focusedLabel()).toBe('Rename');
    await user.keyboard('{ArrowDown}');
    expect(focusedLabel()).toContain('Close');
    await user.keyboard('{ArrowDown}');
    expect(focusedLabel()).toBe('Create a new org');
    await user.keyboard('{ArrowUp}');
    expect(focusedLabel()).toContain('Close');
    await user.keyboard('{Home}');
    expect(focusedLabel()).toBe('Create a new org');
    await user.keyboard('{End}');
    expect(focusedLabel()).toContain('Close');
  });

  it('jumps with type-ahead', async () => {
    const user = await open();
    await user.keyboard('r');
    expect(focusedLabel()).toBe('Rename');
    await user.keyboard('o'); // "ro" matches nothing: the focus stays
    expect(focusedLabel()).toBe('Rename');
    await user.keyboard('{Home}');
    await new Promise((resolve) => setTimeout(resolve, 800)); // the buffer resets
    await user.keyboard('o');
    expect(focusedLabel()).toContain('Open chat');
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = await open();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Add' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on Tab and moves on to the next control', async () => {
    const user = await open();
    await user.tab();
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('selects with Enter, closes and returns focus', async () => {
    const user = await open();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
  });
});

describe('Menu items', () => {
  it('ignores a disabled item, which stays in the tree with aria-disabled', async () => {
    const user = userEvent.setup();
    setup({ defaultOpen: true });
    const disabled = screen.getByRole('menuitem', { name: 'Archive' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await user.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu()).toBeInTheDocument();
  });

  it('draws rich, danger and separator parts', () => {
    setup({ defaultOpen: true });
    const rich = screen.getByRole('menuitem', { name: /Open chat/ });
    expect(rich).toHaveClass('ds-menu__item--rich');
    expect(rich).toHaveAccessibleName('Open chat');
    expect(rich).toHaveAccessibleDescription('Opens the chat in a new tab.');
    expect(screen.getByRole('menuitem', { name: /Close/ })).toHaveClass('ds-menu__item--danger');
    expect(screen.getByRole('separator')).toHaveClass('ds-menu__sep');
    expect(screen.getByRole('menu')).toHaveClass('ds-overlay-surface', 'ds-menu');
  });

  it('closes on a press outside, without moving focus', async () => {
    const user = userEvent.setup();
    setup({ defaultOpen: true });
    await user.click(screen.getByRole('button', { name: 'After' }));
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('takes forced state classes for documentation', () => {
    setup({ inline: true, items: [{ id: 'a', label: 'Hovered', className: 'is-hover' }] });
    expect(screen.getByRole('menuitem')).toHaveClass('is-hover');
  });
});

describe('Menu as a context menu', () => {
  const rail = <button type="button">Nora (Engineering)</button>;

  it('opens on right click, the Menu key and Shift+F10, not on click', async () => {
    const user = userEvent.setup();
    setup({ contextMenu: true, trigger: rail });
    const tile = screen.getByRole('button', { name: 'Nora (Engineering)' });
    await user.click(tile);
    expect(menu()).not.toBeInTheDocument();
    await user.pointer({ keys: '[MouseRight]', target: tile });
    expect(menu()).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Create a new org' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    await user.keyboard('{ContextMenu}');
    expect(menu()).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    await user.keyboard('{Shift>}{F10}{/Shift}');
    expect(menu()).toBeInTheDocument();
  });
});

describe('Menu placement', () => {
  it('records the side and alignment it chose', () => {
    setup({ defaultOpen: true, align: 'end' });
    expect(screen.getByRole('menu')).toHaveAttribute('data-side');
    expect(screen.getByRole('menu')).toHaveAttribute('data-align');
  });
});

describe('Menu accessibility', () => {
  it('has no detectable violations, open or inline', async () => {
    const { container, unmount } = setup({ defaultOpen: true });
    await expectNoA11yViolations(container);
    unmount();
    const inline = setup({ inline: true });
    await expectNoA11yViolations(inline.container);
  });
});

describe('Menu placement right', () => {
  it('opens to the right of the trigger, top aligned, 8 px away', async () => {
    const user = userEvent.setup();
    setup({ placement: 'right' });
    const trigger = screen.getByRole('button', { name: 'Add' });
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ top: 120, bottom: 160, left: 16, right: 56, width: 40, height: 40, x: 16, y: 120, toJSON: () => ({}) });
    await user.click(trigger);
    const panel = menu()!;
    expect(panel).toHaveStyle({ top: '120px', left: '64px' });
    expect(panel).toHaveAttribute('data-side', 'right');
    vi.restoreAllMocks();
  });
});

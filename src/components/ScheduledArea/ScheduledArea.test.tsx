import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import * as stories from './ScheduledArea.stories';
import { ScheduledArea } from './ScheduledArea';
import type { ScheduledAreaProps } from './ScheduledArea';
import { ScheduledGroup } from './ScheduledGroup';
import { ScheduledRow } from './ScheduledRow';
import { expectNoA11yViolations } from '../_internal/axe';
import { readSrc, rule } from '../../../test/css-helpers';

const base: ScheduledAreaProps = { label: 'Scheduled', title: 'Scheduled', backLabel: 'Back to chat', onBack: () => undefined };
const noop = () => undefined;
const more = { label: 'More actions', items: [{ id: 'pause', label: 'Pause' }] };
const newMenu = { label: 'New', menuLabel: 'New task', items: [{ id: 'chat', label: 'Ask in chat' }] };
const nested = 'button button, button a, a button, a a';

function Row({ onOpen = noop }: { onOpen?: () => void }) {
  return (
    <ScheduledRow name="Weekly numbers" frequency="Every Monday at 09:00" nextRun="Next: Mon at 09:00" status={{ tone: 'fine', label: 'Done' }} avatar={{ name: 'Leo' }} more={more} onOpen={onOpen} openLabel="Weekly numbers, Leo, every Monday at 09:00, last run Done" />
  );
}

describe('ScheduledArea', () => {
  it('is a region with a focusable heading, not a dialog, and renders nothing for absent props', () => {
    const headingRef = { current: null as HTMLHeadingElement | null };
    const { container } = render(<ScheduledArea {...base} headingRef={headingRef} />);
    const region = screen.getByRole('region', { name: 'Scheduled' });
    expect(screen.queryByRole('dialog')).toBeNull();
    headingRef.current!.focus();
    expect(screen.getByRole('heading', { level: 2, name: 'Scheduled' })).toHaveFocus();
    expect(within(region).getAllByRole('button').map((b) => b.textContent)).toEqual(['Back to chat']);
    expect(container.querySelector('.ds-scheduled__head')!.childElementCount).toBe(1);
    expect(container.querySelector('.ds-scheduled__column')!.childElementCount).toBe(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('tabs through back, New, refresh, search, filter, rows and group headings, and Enter opens a row', async () => {
    const onOpen = vi.fn();
    render(
      <ScheduledArea {...base} newMenu={newMenu} accountLine="Account" filter={<select aria-label="In charge" />} checkedText="Checked at 09:12" refresh={{ label: 'Check again', onClick: noop }} search={{ label: 'Search by name', value: '', onChange: noop }}>
        <ScheduledGroup label="On">
          <Row onOpen={onOpen} />
        </ScheduledGroup>
        <ScheduledGroup label="Ended" onToggle={noop} showAll={{ label: 'Show all', onClick: noop }} />
      </ScheduledArea>,
    );
    const user = userEvent.setup();
    const stops = [
      screen.getByRole('button', { name: 'Back to chat' }),
      screen.getByRole('button', { name: 'New' }),
      screen.getByRole('button', { name: 'Check again' }),
      screen.getByRole('searchbox', { name: 'Search by name' }),
      screen.getByRole('combobox', { name: 'In charge' }),
      screen.getByRole('button', { name: /^Weekly numbers, Leo/ }),
      screen.getByRole('button', { name: 'More actions' }),
      screen.getByRole('button', { name: 'Ended' }),
      screen.getByRole('button', { name: 'Show all' }),
    ];
    for (const stop of stops) {
      await user.tab();
      expect(stop).toHaveFocus();
    }
    stops[5]!.focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('keeps refresh focusable while busy and ignores presses', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<ScheduledArea {...base} refresh={{ label: 'Check again', onClick }} />);
    const button = screen.getByRole('button', { name: 'Check again' });
    button.focus();
    rerender(<ScheduledArea {...base} refresh={{ label: 'Check again', onClick, busy: true }} />);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows skeleton rows with the head and notes while loading', () => {
    render(
      <ScheduledArea {...base} notes={['A note']} search={{ label: 'Search', value: '', onChange: noop }} loading={{ label: 'Loading tasks', rows: 2 }}>
        <p>rows</p>
      </ScheduledArea>,
    );
    expect(screen.getByRole('group', { name: 'Loading tasks' }).children).toHaveLength(2);
    expect(screen.getByText('A note')).toBeInTheDocument();
    expect(screen.queryByText('rows')).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('keeps one filled button: the empty action is filled only without the head menu', async () => {
    const onClick = vi.fn();
    const onExample = vi.fn();
    const empty = { title: 'Nothing scheduled yet', action: { label: 'Add one', onClick }, examplesLabel: 'Examples', examples: [{ id: '1', label: 'Every Friday, a summary', onClick: onExample }] };
    const { container, rerender } = render(
      <ScheduledArea {...base} empty={empty}>
        <ScheduledGroup label="Others">
          <ScheduledRow name="Press review" />
        </ScheduledGroup>
      </ScheduledArea>,
    );
    expect(screen.getByRole('button', { name: 'Add one' })).toHaveClass('ds-button--primary');
    expect(screen.getByRole('list', { name: 'Others' })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('group', { name: 'Examples' })).getByRole('button', { name: 'Every Friday, a summary' }));
    expect(onExample).toHaveBeenCalledOnce();
    rerender(<ScheduledArea {...base} newMenu={newMenu} empty={empty} />);
    expect(container.querySelectorAll('.ds-button--primary')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Add one' })).toHaveClass('ds-button--quiet');
    rerender(<ScheduledArea {...base} empty={{ title: 'Nothing', action: newMenu }} />);
    await userEvent.click(screen.getByRole('button', { name: 'New' }));
    expect(screen.getByRole('menuitem', { name: 'Ask in chat' })).toBeInTheDocument();
  });

  it('draws the detail in place of the list, with the back button, and returns focus to the row', () => {
    const onBack = vi.fn();
    const list = (
      <ScheduledGroup label="On">
        <Row />
      </ScheduledGroup>
    );
    const { rerender } = render(<ScheduledArea {...base}>{list}</ScheduledArea>);
    const row = screen.getByRole('button', { name: /^Weekly numbers/ });
    row.focus();
    rerender(
      <ScheduledArea {...base} backLabel="All tasks" onBack={onBack} newMenu={newMenu} detail={<p>Detail</p>}>
        {list}
      </ScheduledArea>,
    );
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button', { name: 'New' })).toBeNull();
    expect(screen.getByRole('button', { name: 'All tasks' })).toHaveFocus();
    (document.activeElement as HTMLElement).blur();
    rerender(<ScheduledArea {...base}>{list}</ScheduledArea>);
    expect(row).toHaveFocus();
  });

  it('shows exactly one back button over a real detail', async () => {
    const { TaskDetail } = composeStories(stories);
    const { container } = render(<TaskDetail />);
    expect(screen.getByRole('region', { name: 'Decisions from the channel' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'All scheduled tasks' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Back to chat' })).toBeNull();
    await expectNoA11yViolations(container);
  });

  it('has a live region that is there before its text, and a last line', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<ScheduledArea {...base} footer={{ text: 'Is one missing?', linkLabel: 'Add it', onClick }} />);
    const status = screen.getByRole('status');
    rerender(<ScheduledArea {...base} status="Checked again" />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('Checked again');
    rerender(<ScheduledArea {...base} footer={{ text: 'Is one missing?', linkLabel: 'Add it', onClick }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add it' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('has no nested interactive elements and no axe violations', async () => {
    const { container } = render(
      <ScheduledArea {...base} newMenu={newMenu} accountLine="Account" refresh={{ label: 'Check again', onClick: noop }} search={{ label: 'Search by name', value: '', onChange: noop }}>
        <ScheduledGroup label="On" count={2} onToggle={noop}>
          <Row />
          <ScheduledRow name="Press review" chip="Made by Claude" frequency="Daily" link={{ label: 'Open on Claude', hint: 'opens in the browser', onClick: noop }} />
        </ScheduledGroup>
      </ScheduledArea>,
    );
    expect(container.querySelector(nested)).toBeNull();
    await expectNoA11yViolations(container);
  });
});

describe('ScheduledGroup', () => {
  it('names its list, and hides the rows and "Show all" when closed', () => {
    function Closing() {
      const [open, setOpen] = useState(true);
      return (
        <ScheduledGroup label="Ended" open={open} onToggle={() => setOpen(!open)} showAll={{ label: 'Show all', onClick: noop }}>
          <Row />
        </ScheduledGroup>
      );
    }
    render(<Closing />);
    const toggle = screen.getByRole('button', { name: 'Ended' });
    expect(screen.getByRole('list', { name: 'Ended' })).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show all' })).toBeNull();
  });

  it('moves focus to the first new row once "Show all" goes away', async () => {
    function All() {
      const [all, setAll] = useState(false);
      return (
        <ScheduledGroup label="Ended" showAll={all ? undefined : { label: 'Show all', onClick: () => setAll(true) }}>
          <ScheduledRow key="a" name="First" />
          {all ? <ScheduledRow key="b" name="Second" link={{ label: 'Open second', hint: 'opens in the browser', onClick: noop }} /> : null}
        </ScheduledGroup>
      );
    }
    render(<All />);
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(screen.getByRole('button', { name: /^Open second/ })).toHaveFocus();
  });

  it('has no heading button without `onToggle`', () => {
    render(<ScheduledGroup label="On" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { level: 3, name: 'On' })).toBeInTheDocument();
  });
});

describe('ScheduledRow', () => {
  it('with `onOpen` is one button named by the sentence, beside the menu button', async () => {
    const onOpen = vi.fn();
    const { container } = render(<ul><Row onOpen={onOpen} /></ul>);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Weekly numbers, Leo, every Monday at 09:00, last run Done', 'More actions']);
    expect(container.querySelector(nested)).toBeNull();
    await userEvent.click(screen.getByText('Every Monday at 09:00'));
    expect(onOpen).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(screen.getByRole('menuitem', { name: 'Pause' })).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('without `onOpen` is not interactive, names the owner by the picture and leaves nothing for absent props', () => {
    const { container } = render(<ul><ScheduledRow name="Friday summary" avatar={{ name: 'Sam' }} /></ul>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('img', { name: 'Sam' })).toBeInTheDocument();
    expect(container.querySelector('li')).not.toHaveClass('ds-scheduled-row--open');
    expect(container.querySelector('.ds-scheduled-row__meta, .ds-scheduled-row__last, .ds-scheduled-row__mark, .ds-scheduled-row__actions, .ds-chip')).toBeNull();
  });

  it('outside the org offers Assign and a link whose hint is read', async () => {
    const assign = vi.fn();
    const open = vi.fn();
    render(<ul><ScheduledRow name="Press review" assign={{ label: 'Assign', ariaLabel: 'Assign Press review', onClick: assign }} link={{ label: 'Open on Claude', hint: 'opens in the browser', onClick: open }} /></ul>);
    expect(screen.queryByRole('img')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Assign Press review' }));
    await userEvent.click(screen.getByRole('button', { name: 'Open on Claude, opens in the browser' }));
    expect(assign).toHaveBeenCalledOnce();
    expect(open).toHaveBeenCalledOnce();
  });

  describe('Assign while busy or disabled', () => {
    function Assign({ onClick = noop, onOpen = noop, busy, disabled }: { onClick?: () => void; onOpen?: () => void; busy?: boolean; disabled?: boolean }) {
      return (
        <ul>
          <ScheduledRow name="Press review" onOpen={onOpen} openLabel="Press review, daily" assign={{ label: 'Assign', ariaLabel: 'Assign Press review', onClick, busy, disabled }} />
        </ul>
      );
    }
    const button = () => screen.getByRole('button', { name: 'Assign Press review' });

    it.each([
      ['busy', { busy: true }, 'true', null],
      ['disabled', { disabled: true }, null, 'true'],
      ['both', { busy: true, disabled: true }, 'true', 'true'],
    ] as const)('%s: stays focusable and ignores click, Enter and Space, without opening the row', async (_, state, ariaBusy, ariaDisabled) => {
      const onClick = vi.fn();
      const onOpen = vi.fn();
      render(<Assign onClick={onClick} onOpen={onOpen} {...state} />);
      expect(button().getAttribute('aria-busy')).toBe(ariaBusy);
      expect(button().getAttribute('aria-disabled')).toBe(ariaDisabled);
      expect(button()).not.toHaveAttribute('disabled');
      expect(Boolean(button().querySelector('.ds-spinner'))).toBe(ariaBusy === 'true');
      const user = userEvent.setup();
      await user.click(button());
      expect(button()).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(onClick).not.toHaveBeenCalled();
      expect(onOpen).not.toHaveBeenCalled();
    });

    it.each([{ busy: true }, { disabled: true }])('keeps focus going to %o and back', async (state) => {
      const onClick = vi.fn();
      const { rerender } = render(<Assign onClick={onClick} />);
      const node = button();
      node.focus();
      rerender(<Assign onClick={onClick} {...state} />);
      expect(button()).toBe(node);
      expect(node).toHaveFocus();
      rerender(<Assign onClick={onClick} />);
      expect(button()).toBe(node);
      expect(node).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(onClick).toHaveBeenCalledOnce();
    });

    it('is unchanged without the two props', () => {
      const { container, rerender } = render(<Assign />);
      const plain = container.innerHTML;
      expect(button()).not.toHaveAttribute('aria-busy');
      expect(button()).not.toHaveAttribute('aria-disabled');
      expect(button()).not.toHaveAttribute('disabled');
      expect(button().innerHTML).toBe('Assign');
      rerender(<Assign busy={false} disabled={false} />);
      expect(container.innerHTML).toBe(plain);
    });
  });

  it('shows words in place of the result, and the mark wins', () => {
    const { rerender } = render(<ul><ScheduledRow name="Ideas" statusText="Result not read" /></ul>);
    expect(screen.getByText('Result not read')).toBeInTheDocument();
    rerender(<ul><ScheduledRow name="Ideas" statusText="Result not read" status={{ tone: 'fine', label: 'Done' }} /></ul>);
    expect(screen.queryByText('Result not read')).toBeNull();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('makes a cut name reachable from the keyboard, with its tooltip', async () => {
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(500);
    render(<ul><ScheduledRow name="A very long task name" /></ul>);
    await userEvent.tab();
    expect(screen.getByText('A very long task name', { selector: '.ds-scheduled-row__name' })).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('A very long task name');
    scroll.mockRestore();
  });

  it('adds no tab stop and no tooltip while the name fits', async () => {
    render(<ul><ScheduledRow name="Short" /></ul>);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('ScheduledArea stylesheet contract', () => {
  const css = readSrc('components/ScheduledArea/ScheduledArea.css');

  it('follows its own width, keeps the column and the row height on tokens', () => {
    expect(rule(css, '.ds-scheduled')).toContain('container: ds-scheduled / inline-size');
    expect(rule(css, '.ds-scheduled__column')).toContain('max-width: var(--size-chat-max)');
    expect(rule(css, '.ds-scheduled-row')).toContain('min-height: var(--space-56)');
    expect(css).toContain('@container ds-scheduled (width < 560px)');
    expect(css).not.toContain('app-region');
  });
});

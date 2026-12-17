import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import type { TabsVariant } from './Tabs';
import { expectNoA11yViolations } from '../_internal/axe';

function Demo({
  variant = 'conversation',
  onClose,
  onValueChange,
}: {
  variant?: TabsVariant;
  onClose?: () => void;
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState('a');
  return (
    <Tabs
      variant={variant}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    >
      <TabList aria-label="Chats">
        <Tab value="a" busy busyLabel="Working" onClose={onClose} closeLabel="Close Nora">
          Nora (Engineering)
        </Tab>
        <Tab value="b" onClose={onClose} closeLabel="Close Ivo">
          Ivo (Design)
        </Tab>
        <Tab value="c" disabled>
          Lena (Legal)
        </Tab>
        <Tab value="d">Cleo (Finance)</Tab>
      </TabList>
      <TabPanel value="a">Panel a</TabPanel>
      <TabPanel value="b">Panel b</TabPanel>
      <TabPanel value="c">Panel c</TabPanel>
      <TabPanel value="d">Panel d</TabPanel>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('wires tablist, tab and tabpanel with ARIA', () => {
    render(<Demo />);
    expect(screen.getByRole('tablist', { name: 'Chats' })).not.toHaveAttribute('aria-orientation');
    const tab = screen.getByRole('tab', { name: /Nora/ });
    expect(tab).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel');
    expect(tab).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    expect(panel).toHaveTextContent('Panel a');
    expect(screen.getByRole('tab', { name: /Ivo/ })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('Panel b')).not.toBeVisible();
  });

  it('uses a roving tabindex: the selected tab is the one tab stop', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
    await user.tab();
    expect(tabs[0]).toHaveFocus();
    await user.tab();
    // Focus leaves the list: the close button of the selected tab is next, then out.
    expect(tabs[1]).not.toHaveFocus();
  });

  it('Right and Left move and select, skip disabled tabs and wrap', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Demo onValueChange={onValueChange} />);
    screen.getByRole('tab', { name: /Nora/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Ivo/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /Ivo/ })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Cleo/ })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /Cleo/ })).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith('d');
    expect(screen.getByText('Panel d')).toBeVisible();
  });

  it('Home and End jump to the first and last enabled tab', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    screen.getByRole('tab', { name: /Ivo/ }).focus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /Cleo/ })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('a list tab is vertical and answers Up and Down, not Left and Right', async () => {
    const user = userEvent.setup();
    render(<Demo variant="list" />);
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
    screen.getByRole('tab', { name: /Nora/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('tab', { name: /Ivo/ })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveClass('ds-tab--list');
  });

  it('a click selects, and a disabled tab cannot be selected', async () => {
    const user = userEvent.setup();
    render(<Demo variant="underline" />);
    await user.click(screen.getByRole('tab', { name: /Cleo/ }));
    expect(screen.getByRole('tab', { name: /Cleo/ })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: /Lena/ }));
    expect(screen.getByRole('tab', { name: /Lena/ })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tab', { name: /Cleo/ })).toHaveClass('ds-tab--underline');
  });

  it('the busy Dot is an image named Working, only on a conversation tab', () => {
    const { rerender } = render(<Demo />);
    expect(screen.getByRole('img', { name: 'Working' })).toHaveClass('ds-dot', 'ds-dot--sm');
    rerender(<Demo variant="underline" />);
    expect(screen.queryByRole('img', { name: 'Working' })).toBeNull();
  });

  it('the close button is a tab stop only on the selected tab, and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Demo onClose={onClose} />);
    const nora = screen.getByRole('button', { name: 'Close Nora' });
    const ivo = screen.getByRole('button', { name: 'Close Ivo' });
    expect(nora).toHaveAttribute('tabindex', '0');
    expect(ivo).toHaveAttribute('tabindex', '-1');
    expect(nora).toHaveClass('ds-icon-button--xs');
    await user.click(ivo);
    expect(onClose).toHaveBeenCalledTimes(1);
    // Closing does not select the tab it belongs to.
    expect(screen.getByRole('tab', { name: /Nora/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('marks the selected conversation wrap and gives a truncating label a Tooltip', () => {
    const { container } = render(
      <Tabs defaultValue="a">
        <TabList aria-label="Chats">
          <Tab value="a" tooltip="Nora (Engineering)">
            Nora (Engineering)
          </Tab>
        </TabList>
        <TabPanel value="a">x</TabPanel>
      </Tabs>,
    );
    expect(container.querySelector('.ds-tab-wrap')).toHaveClass('is-selected');
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('Nora (Engineering)');
  });

  it('throws a clear error outside Tabs', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Tab value="a">x</Tab>)).toThrow('Tab must be used inside Tabs');
    spy.mockRestore();
  });

  it.each(['conversation', 'underline', 'list'] as const)('%s has no detectable accessibility violations', async (variant) => {
    const { container } = render(<Demo variant={variant} />);
    await expectNoA11yViolations(container);
  });

  it('a conversation tab with a close button has no violations except the known sibling-button rule', async () => {
    // The spec puts the close button beside the tab inside the tablist. axe reports that one thing as
    // aria-required-children; every other rule must stay clean.
    const { container } = render(<Demo onClose={() => undefined} />);
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual(['aria-required-children']);
  });

  it('with nothing selected the first enabled tab is the one tab stop', () => {
    render(
      <Tabs variant="underline">
        <TabList aria-label="Views">
          <Tab value="x" disabled>
            One
          </Tab>
          <Tab value="y">Two</Tab>
          <Tab value="z">Three</Tab>
        </TabList>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveAttribute('tabindex', '-1');
  });
});

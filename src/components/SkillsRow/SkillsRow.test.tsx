import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillsList, SkillsRow, SkillsRowSkeleton } from './SkillsRow';
import { expectNoA11yViolations } from '../_internal/axe';

function Rows({ onSelect = () => {}, onConnect = () => {} }: { onSelect?: (id: string) => void; onConnect?: () => void }) {
  return (
    <>
      <SkillsRow
        name="Summarise a thread"
        description="Turns a long conversation into five lines."
        chips={[{ label: 'Ready', tone: 'success', icon: 'check' }, { label: 'Script' }]}
        orgs={[{ name: 'Acme' }, { name: 'Harbor Studio' }]}
        orgsLabel="Used in Acme and Harbor Studio"
        connectLabel="Connect…"
        onConnect={onConnect}
        onSelect={() => onSelect('a')}
      />
      <SkillsRow name="Draft a reply" description="Writes a first answer." chips={[{ label: 'Fork' }]} selected onSelect={() => onSelect('b')} />
      <SkillsRow name="Check a claim" description="Looks for a source." onSelect={() => onSelect('c')} />
    </>
  );
}

describe('SkillsList, select mode', () => {
  it('is a listbox of options with aria-selected', () => {
    render(
      <SkillsList label="Skills">
        <Rows />
      </SkillsList>,
    );
    const list = screen.getByRole('listbox', { name: 'Skills' });
    const options = within(list).getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveAttribute('aria-selected', 'false');
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
  });

  it('is one tab stop; Up, Down, Home and End move the active option; Enter opens it', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <SkillsList label="Skills">
        <Rows onSelect={onSelect} />
      </SkillsList>,
    );
    const list = screen.getByRole('listbox');
    const [first, second, third] = screen.getAllByRole('option');
    await user.tab();
    expect(list).toHaveFocus();
    expect(list).toHaveAttribute('aria-activedescendant', second!.id);
    await user.keyboard('{ArrowDown}');
    expect(list).toHaveAttribute('aria-activedescendant', third!.id);
    await user.keyboard('{ArrowDown}');
    expect(list).toHaveAttribute('aria-activedescendant', third!.id);
    await user.keyboard('{Home}');
    expect(list).toHaveAttribute('aria-activedescendant', first!.id);
    await user.keyboard('{End}');
    expect(list).toHaveAttribute('aria-activedescendant', third!.id);
    await user.keyboard('{ArrowUp}');
    expect(list).toHaveAttribute('aria-activedescendant', second!.id);
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('selects on click and leaves the connect button to the open mode, since a listbox holds only options', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <SkillsList label="Skills">
        <Rows onSelect={onSelect} />
      </SkillsList>,
    );
    await user.click(screen.getAllByRole('option')[0]!);
    expect(onSelect).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('chips carry text, and the stacked tiles are named once', () => {
    render(
      <SkillsList label="Skills">
        <Rows />
      </SkillsList>,
    );
    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(screen.getByText('Used in Acme and Harbor Studio')).toHaveClass('ds-visually-hidden');
  });

  it('has no detectable accessibility violations, with skeleton rows while loading', async () => {
    const { container } = render(
      <div>
        <SkillsList label="Skills">
          <Rows />
        </SkillsList>
        <SkillsList label="Loading skills" loading>
          <SkillsRowSkeleton />
          <SkillsRowSkeleton />
        </SkillsList>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('SkillsList, open mode', () => {
  it('is a plain list of button rows, each its own tab stop, with aria-current when selected', async () => {
    const onSelect = vi.fn();
    const onConnect = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SkillsList label="Skills" mode="open">
        <Rows onSelect={onSelect} onConnect={onConnect} />
      </SkillsList>,
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Skills' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    const open = screen.getByRole('button', { name: /Draft a reply/ });
    expect(open).toHaveAttribute('aria-current', 'true');
    await user.tab();
    expect(screen.getByRole('button', { name: /Summarise a thread/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('a');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Connect…' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onConnect).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });
});

describe('SkillsRowSkeleton', () => {
  it('is hidden from assistive technology and shares the row class', () => {
    const { container } = render(
      <SkillsList label="Loading" loading>
        <SkillsRowSkeleton />
      </SkillsList>,
    );
    const li = container.querySelector('li')!;
    expect(li).toHaveAttribute('aria-hidden', 'true');
    expect(li).toHaveClass('ds-skills-row', 'ds-skills-row--skeleton');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(container.querySelector('ul')).toHaveAttribute('aria-busy', 'true');
  });
});

describe('SkillsRow aside slots', () => {
  it('draws custom aside content in both modes and prefers it over the not-connected text', () => {
    const { rerender } = render(
      <SkillsList label="Skills" mode="open">
        <SkillsRow name="A" description="d" aside={<span>Roles</span>} notConnectedText="Not connected" />
      </SkillsList>,
    );
    expect(screen.getByText('Roles')).toBeInTheDocument();
    expect(screen.queryByText('Not connected')).toBeNull();
    rerender(
      <SkillsList label="Skills">
        <SkillsRow name="A" description="d" aside={<span>Roles</span>} />
      </SkillsList>,
    );
    expect(screen.getByText('Roles')).toBeInTheDocument();
  });

  it('draws the not-connected text and lets the connect button be named, disabled and busy', () => {
    const { rerender } = render(
      <SkillsList label="Skills" mode="open">
        <SkillsRow name="A" description="d" notConnectedText="Not connected" connectLabel="Connect…" connectAriaLabel="Connect A" connectDisabled />
      </SkillsList>,
    );
    expect(screen.getByText('Not connected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect A' })).toBeDisabled();
    rerender(
      <SkillsList label="Skills" mode="open">
        <SkillsRow name="A" description="d" connectLabel="Connect…" connectBusy />
      </SkillsList>,
    );
    expect(screen.getByRole('button', { name: /Connect/ })).toHaveAttribute('aria-busy', 'true');
  });
});

describe('SkillsRow connect disabled reason', () => {
  const row = (extra = {}) => (
    <SkillsList label="Skills" mode="open">
      <SkillsRow name="Export a report" description="Sends it." connectLabel="Connect…" connectDisabled {...extra} />
    </SkillsList>
  );

  it('describes the disabled button with the reason and shows it in a Tooltip on hover', async () => {
    render(row({ connectDisabledReason: 'Connect a folder first.' }));
    const button = screen.getByRole('button', { name: 'Connect…' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Connect a folder first.');
    await userEvent.hover(button.closest('.ds-tooltip-anchor') as HTMLElement);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Connect a folder first.');
  });

  it('shows no reason without connectDisabled or without text', () => {
    const { rerender } = render(row({ connectDisabled: false, connectDisabledReason: 'Nope.' }));
    expect(screen.getByRole('button', { name: 'Connect…' })).toBeEnabled();
    expect(screen.queryByText('Nope.')).toBeNull();
    rerender(row());
    expect(screen.getByRole('button', { name: 'Connect…' })).not.toHaveAccessibleDescription();
  });
});

describe('SkillsList enter motion', () => {
  const list = (names: string[], filtered = false) => (
    <SkillsList label="Skills" mode="open" filtered={filtered}>
      {names.map((n) => (
        <SkillsRow key={n} name={n} description="d" />
      ))}
    </SkillsList>
  );

  it('rows there at mount, and rows a filter brings back, do not play the enter', () => {
    const { container, rerender } = render(list(['a', 'b', 'c'], true));
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(0);
    rerender(list(['b'], true));
    rerender(list(['a', 'b', 'c'], true));
    expect(container.querySelectorAll('li')).toHaveLength(3);
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(0);
  });

  it('a row added to an unfiltered list enters; the skeleton row does not carry the class', () => {
    const { container, rerender } = render(list(['a']));
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(0);
    rerender(list(['a', 'b']));
    expect(container.querySelectorAll('.ds-list-enter')).toHaveLength(1);
    const { container: skeleton } = render(<SkillsRowSkeleton />);
    expect(skeleton.querySelector('.ds-list-enter')).toBeNull();
  });

  it('reserves the scrollbar gutter on the scroll containers of the lists', () => {
    const read = (f: string) => readFileSync(join(__dirname, f), 'utf8');
    expect(read('../SkillsArea/SkillsArea.css').match(/scrollbar-gutter: stable/g)).toHaveLength(2);
    expect(read('../AppShell/AppShell.css')).toMatch(/\.ds-app-shell__side \{[^}]*scrollbar-gutter: stable/);
  });
});

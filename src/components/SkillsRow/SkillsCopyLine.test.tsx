import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkillsCopyLine } from './SkillsCopyLine';
import { SkillsList, SkillsRow } from './SkillsRow';
import type { SkillsRowProps } from './SkillsRow';
import { expectNoA11yViolations } from '../_internal/axe';

const usedByLabel = (names: string[]) => `used by ${names.join(' and ')}`;
const line = (org: string, onOpen = () => {}) => <SkillsCopyLine key={org} title={`Copy in ${org}`} notConnectedText="not connected" onOpen={onOpen} />;
const orgs = ['Acme', 'Harbor Studio', 'Juniper Lane', 'Northwind', 'Orchard Works'];

const list = (props: Partial<SkillsRowProps> = {}, mode: 'open' | 'select' = 'open') => (
  <SkillsList label="Skills" mode={mode}>
    <SkillsRow
      name="Weekly report"
      description="One page."
      connectLabel="Connect"
      copiesLabel="Copies of Weekly report"
      moreCopiesLabel={(n) => `Show ${n} more copies`}
      fewerCopiesLabel="Show fewer"
      copies={orgs.map((org) => line(org))}
      {...props}
    />
  </SkillsList>
);

afterEach(() => vi.restoreAllMocks());

describe('SkillsCopyLine', () => {
  it('names the line from title, note, the first two chips and the users', () => {
    render(
      <ul>
        <SkillsCopyLine title="Copy in Acme" note="Copied from Northwind" chips={[{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]} users={[{ name: 'Design' }, { name: 'Sales' }]} usedByLabel={usedByLabel} />
      </ul>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Copy in Acme Copied from Northwind One Two used by Design and Sales');
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-label');
    expect(screen.queryByText('Three')).toBeNull();
  });

  it('says it is not connected, or takes a whole name from the app, or ends with nothing', () => {
    render(
      <ul>
        {line('Acme')}
        <SkillsCopyLine title="Copy in Northwind" label="Northwind copy" />
        <SkillsCopyLine title="Draft in Acme" chips={[{ label: 'Different' }]} />
      </ul>,
    );
    const [plain, labelled, draft] = screen.getAllByRole('button');
    expect(plain).toHaveAccessibleName('Copy in Acme not connected');
    expect(labelled).toHaveAccessibleName('Northwind copy');
    expect(draft).toHaveAccessibleName('Draft in Acme Different');
  });

  // axe reads the visible text from the DOM text nodes of what is on screen. jsdom has no layout, so the elements hidden on
  // screen are taken out here and the rest is compared as axe does, word by word and in order.
  it('keeps the visible text inside the accessible name, with users and "+N" (WCAG 2.5.3)', () => {
    render(
      <ul>
        <SkillsCopyLine title="Copy in Acme" note="Copied from Northwind" chips={[{ label: 'One' }, { label: 'Two' }]} users={['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ name }))} usedByLabel={usedByLabel} />
        <SkillsCopyLine title="Copy in Juniper" users={[{ name: 'Sales', icon: 'check' }]} />
        {line('Orchard')}
      </ul>,
    );
    const names = ['Copy in Acme Copied from Northwind One Two used by A and B and C and D and E and F', 'Copy in Juniper Sales', 'Copy in Orchard not connected'];
    screen.getAllByRole('button').forEach((button, i) => {
      expect(button).toHaveAccessibleName(names[i]);
      const shown = button.cloneNode(true) as HTMLElement;
      shown.querySelectorAll('.ds-visually-hidden').forEach((hidden) => hidden.remove());
      const visible = shown.textContent!.trim().replace(/\s+/g, ' ');
      expect(visible).not.toBe('');
      expect(`${names[i]} `.startsWith(`${visible} `)).toBe(true);
    });
  });

  it('draws each user as its avatar kind, department by default', () => {
    const { container } = render(
      <ul>
        <SkillsCopyLine title="Copy in Acme" users={[{ name: 'Chief of staff', kind: 'cos' }, { name: 'design' }]} />
      </ul>,
    );
    const [cos, design] = container.querySelectorAll('.ds-avatar');
    expect(cos).toHaveClass('ds-avatar--cos');
    expect(cos).not.toHaveClass('ds-avatar--department', 'ds-avatar--look-neutral');
    expect(design).toHaveClass('ds-avatar--department', 'ds-avatar--look-neutral');
    expect(design!.querySelector('.ds-skills-copy__initial')).toHaveAttribute('data-text', 'D');
  });

  it('draws four avatars and +N, hidden from assistive technology', () => {
    const { container } = render(
      <ul>
        <SkillsCopyLine title="Copy in Acme" users={['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ name }))} />
      </ul>,
    );
    const stack = container.querySelector('.ds-skills-copy__users')!;
    expect(stack).toHaveAttribute('aria-hidden', 'true');
    expect(stack.querySelectorAll('.ds-avatar')).toHaveLength(4);
    expect(stack.querySelector('.ds-skills-copy__extra')).toHaveAttribute('data-text', '+2');
    expect(stack.textContent).toBe('');
  });

  it('shows the full title in a Tooltip only when it is cut', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ul>{line('Acme')}</ul>);
    await user.tab();
    await act(() => new Promise((r) => setTimeout(r, 260)));
    expect(screen.queryByRole('tooltip')).toBeNull();
    unmount();
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
    render(<ul>{line('Acme')}</ul>);
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy in Acme');
  });
});

describe('SkillsRow copies', () => {
  it('is a named nested list with three lines and a toggle that opens the rest', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(list({ onCopiesExpandedChange: onChange }));
    const nested = screen.getByRole('list', { name: 'Copies of Weekly report' });
    expect(within(nested).getAllByRole('listitem')).toHaveLength(3);
    const toggle = screen.getByRole('button', { name: 'Show 2 more copies' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expectNoA11yViolations(container);
    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(within(nested).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelector('button button')).toBeNull();
    await expectNoA11yViolations(container);
  });

  it('tabs through original, Connect, each shown line, then the toggle', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(list({ copies: orgs.map((org) => line(org, () => onOpen(org))) }));
    for (const name of [/^Weekly report/, 'Connect', /Acme/, /Harbor/, /Juniper/, 'Show 2 more copies']) {
      await user.tab();
      expect(screen.getByRole('button', { name })).toHaveFocus();
    }
    await user.keyboard('{Enter}');
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: /Orchard/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledWith('Orchard Works');
  });

  it('can be controlled, and shows every line without a toggle label', () => {
    const { rerender } = render(list({ copiesExpanded: true }));
    expect(screen.getByRole('button', { name: 'Show fewer' })).toBeInTheDocument();
    rerender(list({ moreCopiesLabel: undefined }));
    expect(within(screen.getByRole('list', { name: 'Copies of Weekly report' })).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /Show/ })).toBeNull();
  });

  it('has no toggle for three lines, and no connect button or avatars unless asked', () => {
    render(list({ copies: orgs.slice(0, 3).map((org) => line(org)), connectLabel: undefined }));
    expect(screen.queryByRole('button', { name: /Show|Connect$/ })).toBeNull();
  });

  it('keeps the row as before without copies, and draws none in a listbox', () => {
    const { container, rerender } = render(list({ copies: [] }));
    expect(container.querySelector('.ds-skills-row--grouped, .ds-skills-row__head, ul ul')).toBeNull();
    rerender(list({}, 'select'));
    expect(container.querySelector('ul ul')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps the groups a filter brings back without the enter', () => {
    const { container, rerender } = render(
      <SkillsList label="Skills" mode="open" filtered>
        <SkillsRow name="A" description="d" copies={[line('Acme')]} />
      </SkillsList>,
    );
    rerender(
      <SkillsList label="Skills" mode="open" filtered>
        <SkillsRow name="B" description="d" />
        <SkillsRow name="A" description="d" copies={[line('Acme'), line('Northwind')]} />
      </SkillsList>,
    );
    expect(container.querySelectorAll('.ds-enter')).toHaveLength(0);
  });
});

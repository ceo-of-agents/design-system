import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readSrc, rule } from '../../../test/css-helpers';
import { expectNoA11yViolations } from '../_internal/axe';
import { WaitingCard } from '../WaitingCard/WaitingCard';
import type { WaitingCardProps } from '../WaitingCard/WaitingCard';
import { sampleLabels as labels } from '../WaitingCard/sample';
import { WaitingProblemCard } from '../WaitingProblemCard/WaitingProblemCard';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { WaitingGroupHead, WaitingList } from './WaitingList';

const card = (title: string, primary = false): WaitingCardProps => ({
  kind: 'approve',
  title,
  avatar: { name: 'Research', kind: 'department' },
  kindLabel: 'Approve',
  labels,
  primary,
});

const common = {
  title: 'Waiting on you',
  countLabel: '2 waiting on you',
  focusViewLabel: 'Open focus view',
  focusViewShortcut: 'Cmd+Shift+F',
  emptyLabel: 'Nothing waiting on you',
};

describe('WaitingList', () => {
  it('is a section with a list of cards, a count badge and the focus view button', async () => {
    const onOpenFocusView = vi.fn();
    const user = userEvent.setup();
    render(
      <WaitingList {...common} count={2} onOpenFocusView={onOpenFocusView}>
        <WaitingCard {...card('First', true)} />
        <WaitingCard {...card('Second')} />
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '2 waiting on you' })).toHaveTextContent('2');
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    // One primary in the list: only the first card's affirmative action.
    expect(document.querySelectorAll('.ds-button--primary')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Open focus view' }));
    expect(onOpenFocusView).toHaveBeenCalled();
  });

  it('draws `control` last in the header, and hides it with the cards', async () => {
    const user = userEvent.setup();
    const control = <SegmentedControl label="Group by" options={[{ value: 'a', label: 'Urgency' }, { value: 'b', label: 'Stream' }]} value="a" onValueChange={() => undefined} />;
    const { container } = render(<WaitingList {...common} count={1} control={control} onOpenFocusView={() => undefined}><WaitingCard {...card('First')} /></WaitingList>);
    expect([...container.querySelectorAll('.ds-section-head button')].map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Waiting on you', 'Open focus view', 'Urgency', 'Stream']);
    await user.click(screen.getByRole('button', { name: 'Waiting on you' }));
    expect(screen.queryByRole('group', { name: 'Group by' })).not.toBeInTheDocument();
  });

  it('a group head opens what it names, or is plain text', async () => {
    const onOpen = vi.fn();
    const { container } = render(
      <WaitingList {...common} count={2}>
        <WaitingGroupHead title="Beta launch" count={1} color="blue" onOpen={onOpen} openLabel="Open Beta launch, 1 waiting on you" />
        <WaitingCard {...card('First')} tagLabel="Pricing" tagColor="pink" />
        <WaitingGroupHead title="No stream" count={0} />
      </WaitingList>,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open Beta launch, 1 waiting on you' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Beta launch1', 'No stream']);
    expect([...container.querySelectorAll<HTMLElement>('.ds-look-dot')].map((d) => d.style.backgroundColor)).toEqual(['var(--color-look-blue-bg)', 'var(--color-look-pink-bg)']);
    await expectNoA11yViolations(container);
  });

  it('empty: the line "Nothing waiting on you" and no focus view button', () => {
    render(<WaitingList {...common} count={0} onOpenFocusView={() => undefined} />);
    expect(screen.getByText('Nothing waiting on you')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open focus view' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('only problem cards and no onOpenFocusView: the cards and the count, no focus view button', () => {
    const problem = (title: string) => (
      <WaitingProblemCard title={title} chipLabel="Scheduled" actions={[{ id: 'run', label: 'Run again', onClick: () => undefined }]} dismiss={{ label: 'Dismiss', onClick: () => undefined }} />
    );
    render(
      <WaitingList {...common} count={2}>
        {problem('First: the last run failed')}
        {problem('Second: the last run failed')}
      </WaitingList>,
    );
    expect(screen.getByRole('img', { name: '2 waiting on you' })).toHaveTextContent('2');
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Open focus view' })).not.toBeInTheDocument();
  });

  it('folds with its toggle and keeps the old-format hint under the cards', async () => {
    const user = userEvent.setup();
    render(
      <WaitingList {...common} count={1} oldFormatHint="These items have no action buttons.">
        <WaitingCard {...card('First')} />
      </WaitingList>,
    );
    expect(screen.getByText('These items have no action buttons.')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: /Waiting on you/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <WaitingList {...common} count={1} onOpenFocusView={() => undefined}>
        <WaitingCard {...card('First', true)} />
      </WaitingList>,
    );
    await expectNoA11yViolations(container);
  });
});

/** jsdom does not lay out: the x positions are added up from the declarations, the token values and the drawn icon sizes. */
describe('WaitingList empty line alignment', () => {
  const json = (name: string) => JSON.parse(readFileSync(join(__dirname, `../../../tokens/${name}.json`), 'utf8'));
  const tokens = { ...json('primitive'), ...json('semantic') };
  const token = (path: string[]): number => {
    const value: string = path.reduce((node, key) => node[key], tokens).$value;
    return value.startsWith('{') ? token(value.slice(1, -1).split('.')) : parseFloat(value);
  };
  const head = readSrc('components/PanelSection/PanelSection.css');
  const list = readSrc('components/WaitingList/WaitingList.css');
  const icons = readSrc('components/Icon/Icon.css');

  /** The parts of a declaration in px; nothing when the rule does not set it. */
  const px = (body: string, property: string): number[] => {
    const value = new RegExp(`(?:^|;|\\s)${property}:\\s*([^;]+);`).exec(body)?.[1] ?? '';
    return (value.match(/calc\(var\([^)]*\) \* -1\)|\S+/g) ?? []).map((part) => {
      const name = /var\(--([\w-]+)\)/.exec(part)?.[1];
      const size = name ? token(name.split('-')) : parseFloat(part);
      return part.endsWith('* -1)') ? -size : size;
    });
  };
  /** The left value of a margin or padding shorthand. */
  const left = (body: string, property: string) => {
    const parts = px(body, property);
    return parts[3] ?? parts[1] ?? parts[0] ?? 0;
  };
  const iconWidth = (svg: Element) => {
    const size = svg.classList.contains('ds-icon--12') ? '.ds-icon--12' : '.ds-icon';
    return px(rule(icons, size), 'width')[0]!;
  };

  it('centres the check under the chevron and starts the text where the title starts', () => {
    const { container } = render(<WaitingList {...common} count={0} />);
    const chevron = iconWidth(container.querySelector('.ds-section-head__chevron')!);
    const check = iconWidth(container.querySelector('.ds-waiting-list__empty .ds-icon')!);

    const toggle = rule(head, '.ds-section-head__toggle');
    const chevronX = left(rule(head, '.ds-section-head'), 'padding') + left(toggle, 'margin') + left(toggle, 'padding');
    const titleX = chevronX + chevron + px(toggle, 'gap')[0]!;

    const empty = rule(list, '.ds-waiting-list__empty');
    const inline = list.includes('.ds-waiting-list__empty .ds-icon') ? px(rule(list, '.ds-waiting-list__empty .ds-icon'), 'margin-inline') : [];
    const [before = 0, after = before] = inline;
    const checkX = left(empty, 'padding') + before;
    const textX = checkX + check + after + px(empty, 'gap')[0]!;

    expect({ centre: checkX + check / 2, text: textX }).toEqual({ centre: chevronX + chevron / 2, text: titleX });
  });
});

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { OrgChart, OrgChartNode, OrgCosBadge, orgChipFit, orgColumns, orgRows, orgSkillCount, orgSplitByWidth } from './OrgChart';
import type { OrgNodeData } from './OrgChart';
import { ceo, cos, cosWithSkills, departments, legend, twoRowDepartments } from './sample';
import { expectNoA11yViolations } from '../_internal/axe';

const moreLabel = (n: number, names: string[]) => `+${n} more: ${names.join(', ')}`;

const chart = (props = {}) => (
  <OrgChart
    label="Org chart"
    ceo={ceo}
    cos={cos}
    departments={departments}
    columns={2}
    backLabel="Back to chat"
    emptyTitle="No departments yet"
    emptyText="Robin does the work for now."
    helpersLabel="Helpers"
    menuButtonLabel={(n) => `More about ${n}`}
    menuLabel={(n) => `Actions for ${n}`}
    legend={legend}
    workersMoreLabel={moreLabel}
    {...props}
  />
);

describe('OrgChart layout maths', () => {
  it('computes columns from the canvas width', () => {
    expect(orgColumns(960 - 300)).toBe(2);
    expect(orgColumns(100)).toBe(1);
  });
  it('balances rows', () => {
    expect(orgRows([1, 2, 3, 4, 5, 6, 7], 4).map((r) => r.length)).toEqual([4, 3]);
    expect(orgRows([], 3)).toEqual([]);
  });
});

describe('OrgChart', () => {
  it('is a labelled tree of tree items with levels', () => {
    render(chart());
    expect(screen.getByRole('tree', { name: 'Org chart' })).toBeInTheDocument();
    const items = screen.getAllByRole('treeitem');
    expect(items).toHaveLength(6);
    expect(items[0]!).toHaveAttribute('aria-level', '1');
    expect(items[1]!).toHaveAttribute('aria-level', '2');
    expect(items[2]!).toHaveAttribute('aria-level', '3');
    expect(items[2]!).toHaveAttribute('aria-setsize', '4');
  });

  it('has one tab stop, on the chief of staff, and moves with arrow keys', async () => {
    const user = userEvent.setup();
    render(chart());
    const items = screen.getAllByRole('treeitem');
    expect(items.filter((i) => i.tabIndex === 0)).toHaveLength(1);
    items[1]!.focus();
    await user.keyboard('{ArrowDown}');
    expect(items[2]!).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(items[3]!).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items[0]!).toHaveFocus();
    await user.keyboard('{End}');
    expect(items[5]!).toHaveFocus();
  });

  it('activates on Enter, but not an inert node', async () => {
    const onActivate = vi.fn();
    const user = userEvent.setup();
    render(chart({ onActivate }));
    const items = screen.getAllByRole('treeitem');
    items[2]!.focus();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledTimes(1);
    items[4]!.focus();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('names a node with its status and helpers', () => {
    render(chart());
    expect(screen.getByRole('treeitem', { name: /Sam, Engineering, Opus, Working\. Helpers: sam-reader/ })).toBeInTheDocument();
  });

  it('shows the error banner and no tree', () => {
    render(chart({ state: 'error', error: { title: 'Could not read org.yaml.', reason: 'Line 4: bad indent', actionLabel: 'Ask Robin to fix it' } }));
    expect(screen.getByRole('alert')).toHaveTextContent('Line 4: bad indent');
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(chart({ skillsSwitchLabel: 'Show skills', showSkills: true }));
    await expectNoA11yViolations(container);
  });
});

describe('orgChipFit', () => {
  const base = { available: 200, modelWidth: 40, moreWidth: 28, gap: 4 };
  it('keeps two chips when both stay at least 48 px wide', () => {
    expect(orgChipFit({ ...base, naturals: [60, 60], total: 2 })).toBe(2);
    expect(orgChipFit({ ...base, naturals: [100, 100], total: 3 })).toBe(2);
  });
  it('folds the second chip when sharing the row would push either under 48 px', () => {
    // 200 - 40 - 4 (model) - 28 - 4 (+N) - 4 (between chips) = 120; 20 + 400 shrinks the small chip to 5.7 px.
    expect(orgChipFit({ ...base, naturals: [20, 400], total: 3 })).toBe(1);
    expect(orgChipFit({ ...base, available: 150, naturals: [100, 100], total: 3 })).toBe(1);
  });
  it('always shows one chip, and none when there are no workers', () => {
    expect(orgChipFit({ ...base, available: 10, naturals: [100, 100], total: 2 })).toBe(1);
    expect(orgChipFit({ ...base, naturals: [], total: 0 })).toBe(0);
  });
});

describe('OrgChartNode worker chips', () => {
  const names = ['alpha-reader', 'beta-worker', 'gamma-checker', 'delta-writer'];
  const node = (list: string[], maxChips?: number): OrgNodeData => ({
    id: 'n',
    kind: 'department',
    name: 'Sam',
    workers: { model: 'Sonnet', names: list, maxChips },
  });
  const renderNode = (n: OrgNodeData) =>
    render(<OrgChartNode node={n} level={3} helpersLabel="Helpers" menuButtonLabel="More" menuLabel="Actions" workersMoreLabel={moreLabel} />);
  const chips = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('.ds-org-node__chip'));

  afterEach(() => vi.restoreAllMocks());

  /** jsdom has no layout: give the worker row a width and each chip a natural width. */
  function mockLayout(row: number, natural: number) {
    const cls = (el: HTMLElement, name: string) => el.classList.contains(name);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return cls(this, 'ds-org-node__workers') ? row : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return cls(this, 'ds-org-node__chip-text') ? natural : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      if (cls(this, 'ds-org-node__chip-text')) return natural;
      if (cls(this, 'ds-org-node__chip')) return natural + 16;
      if (cls(this, 'ds-org-node__worker-model')) return 40;
      if (cls(this, 'ds-org-node__more')) return 28;
      return 0;
    });
  }

  it('shows at most two chips and folds the rest into +N', () => {
    const { container } = renderNode(node(names));
    expect(chips(container)).toHaveLength(2);
    expect(container.querySelector('.ds-org-node__more')).toHaveTextContent('+2');
    expect(chips(renderNode(node(names, 5)).container)).toHaveLength(2);
  });

  it('draws the worker row once for assistive technology: hidden, the node name carries the helpers', () => {
    const { container } = renderNode(node(names));
    const row = container.querySelector('.ds-org-node__workers')!;
    expect(row).toHaveAttribute('aria-hidden', 'true');
    expect(row).not.toHaveAttribute('role');
    expect(row.querySelectorAll('[title], [aria-label]')).toHaveLength(0);
    expect(screen.getByRole('treeitem', { name: /Helpers: alpha-reader, beta-worker, gamma-checker, delta-writer, Sonnet/ })).toBeInTheDocument();
  });

  it('gives each chip a Tooltip: the description when there is one, else the full name', async () => {
    const user = userEvent.setup();
    const n = node(names);
    n.workers!.descriptions = { 'alpha-reader': 'Reads the code.' };
    const { container } = renderNode(n);
    const [first, second] = chips(container);
    expect(within(first!).getByText('alpha-reader')).toBeInTheDocument();
    await user.hover(first!);
    expect(await screen.findByText('Reads the code.')).toBeInTheDocument();
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(3);
    expect(container.querySelectorAll('[role="tooltip"]')[1]).toHaveTextContent('beta-worker');
    expect(second).not.toHaveAttribute('title');
  });

  it('lists the hidden workers in the +N tooltip, in the words of the label prop', () => {
    const { container } = renderNode(node(names));
    const more = container.querySelector('.ds-org-node__more')!;
    expect(more).toHaveTextContent('+2');
    expect(container.querySelector('.ds-org-node__more-anchor [role="tooltip"]')).toHaveTextContent('+2 more: gamma-checker, delta-writer');
  });

  it('folds the second chip into +N when two chips would not fit', () => {
    mockLayout(150, 200); // jsdom has no gap: 150 - 40 (model) = 110 for two 216 px chips: 55 each, both stay above 48
    const { container, unmount } = renderNode(node(['alpha-reader', 'beta-worker']));
    expect(chips(container)).toHaveLength(2);
    unmount();
    mockLayout(130, 200); // 130 - 40 = 90: 45 each, under 48
    const folded = renderNode(node(['alpha-reader', 'beta-worker']));
    expect(chips(folded.container)).toHaveLength(1);
    expect(folded.container.querySelector('.ds-org-node__more-anchor [role="tooltip"]')).toHaveTextContent('+1 more: beta-worker');
  });
});

describe('OrgChart skills layer (static)', () => {
  const pillsFor = (extra = {}) => {
    const deps: OrgNodeData[] = [
      { ...departments[0]!, skills: { countLabel: '3 skills', ariaLabel: '3 for Sam. Open skills.', moreLabel: '+2', pills: [
        { id: 'a', name: 'code-review', markers: [{ kind: 'needs-check', label: 'Needs a check' }, { kind: 'adapted', label: 'Adapted by this org' }], usedByCosLabel: 'Used by Robin' },
        { id: 'b', name: 'release', plugin: 'ship', markers: [{ kind: 'changed', label: 'The original changed' }, { kind: 'needs-tools', label: 'Needs tools or plugin files' }] },
      ] } },
      departments[1]!,
    ];
    return chart({ departments: deps, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...extra });
  };

  it('draws pills with marker words as description, the badge, and the dashed "+n" pills', () => {
    const { container } = render(pillsFor());
    const pill = screen.getByRole('button', { name: /code-review/ });
    expect(pill).toHaveAttribute('aria-description', 'Needs a check. Adapted by this org. Used by Robin');
    expect(pill.querySelector('.ds-org-pill__badge')).not.toBeNull();
    expect(container.querySelector('.ds-org-pill__marker--needs-tools svg')).not.toBeNull();
    expect(container.querySelector('.ds-org-pill__marker--changed .ds-org-pill__dot')).not.toBeNull();
    const more = Array.from(container.querySelectorAll('.ds-org-pill--more')).map((e) => e.textContent);
    expect(more).toEqual(['+2', '+4 more skills']);
  });

  it('shows only the count and the most urgent marker icon; the note is in the aria-label', () => {
    const deps: OrgNodeData[] = [
      { ...departments[0]!, skills: { countLabel: '3 skills', ariaLabel: '3 for Sam, one needs a check. Open skills.', marker: 'needs-check' } },
    ];
    const { container } = render(chart({ departments: deps }));
    const button = screen.getByRole('button', { name: '3 for Sam, one needs a check. Open skills.' });
    expect(button.textContent).toBe('3 skills');
    expect(button.querySelector('.ds-org-pill__marker--needs-check svg')).not.toBeNull();
    expect(container.querySelectorAll('.ds-org-node__skills')).toHaveLength(1);
  });

  it('gives every sample department a count label ("No skills" when none)', () => {
    for (const d of departments) expect(d.skills?.countLabel).toBeTruthy();
  });

  it('draws the chief of staff badge sample with the initial', () => {
    const { container } = render(<OrgCosBadge avatar={cos.avatar} name={cos.name} />);
    expect(container.querySelector('.ds-org-pill__badge')?.textContent).toBe('R');
  });

  it('lights a department and its pills and dims the rest with classes, not opacity', () => {
    const { container } = render(pillsFor({ highlight: { nodeId: 'eng' } }));
    expect(container.querySelector('[data-node-id="eng"]')).toHaveClass('is-lit');
    expect(container.querySelector('[data-node-id="des"]')).toHaveClass('is-dimmed');
    expect(container.querySelector('[data-node-id="cos"]')).toHaveClass('is-dimmed');
    expect(container.querySelectorAll('.ds-org-pill.is-lit')).toHaveLength(2);
    expect(container.querySelector('.ds-org-pill--more')).not.toHaveClass('is-dimmed');
  });

  it('draws worker stubs at rest and skill links only for the lit set, dashed and hidden from assistive tech', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const w = this.classList.contains('ds-org-chart__stage') ? 800 : 100;
      return { left: 0, top: 0, right: w, bottom: 40, width: w, height: 40, x: 0, y: 0, toJSON: () => ({}) };
    });
    const rest = render(pillsFor());
    const svg = rest.container.querySelector('.ds-org-chart__links')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelectorAll('.ds-org-chart__link--stub').length).toBeGreaterThanOrEqual(1);
    expect(svg.querySelectorAll('.ds-org-chart__link--skill')).toHaveLength(0);
    rest.unmount();
    const lit = render(pillsFor({ highlight: { nodeId: 'eng' } }));
    const links = lit.container.querySelectorAll('.ds-org-chart__link--skill');
    expect(links).toHaveLength(2); // Sam's two pills
    links.forEach((l) => expect(l).toHaveAttribute('stroke-dasharray', '4 3'));
    expect(lit.container.querySelector('.ds-org-chart__link.is-dimmed')).toBeNull();
    vi.restoreAllMocks();
  });

  it('shows the looks file note as a status banner', () => {
    render(chart({ looksNote: { tone: 'warning', text: 'The look of Sam has a problem.', actionLabel: 'Ask Robin to fix' } }));
    expect(screen.getByText('The look of Sam has a problem.').closest('[role="status"]')).toHaveClass('ds-banner--warning');
    expect(screen.getByRole('button', { name: 'Ask Robin to fix' })).toBeInTheDocument();
  });

  it('draws the transfer icon on a waiting handoff', () => {
    const { container } = render(chart());
    expect(container.querySelector('.ds-org-node__status-line svg')).not.toBeNull();
  });
});

describe('OrgChart skills layer (several rows of departments)', () => {
  const rowsChart = (props = {}) =>
    chart({ cos: cosWithSkills, departments: twoRowDepartments, columns: 3, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...props });
  const band = (c: HTMLElement, b: number) => c.querySelector<HTMLElement>(`[data-band="${b}"]`)!;
  const pillNames = (el: HTMLElement) => Array.from(el.querySelectorAll('[data-pill-id]')).map((p) => p.querySelector('.ds-org-pill__name')?.textContent);

  afterEach(() => vi.restoreAllMocks());

  it('draws one pill band per row, the chief of staff first in the first band, and a lane in the band with rows below', () => {
    const { container } = render(rowsChart());
    expect(container.querySelectorAll('[data-band]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-band-space]')).toHaveLength(2);
    expect(pillNames(band(container, 0))).toEqual(['weekly-plan', 'inbox-triage', 'code-review', 'release', 'brand-voice']);
    expect(pillNames(band(container, 1))).toEqual(['budget-check', 'invoice-draft', 'runbook', 'reply-draft', 'code-review']);
    expect(band(container, 0)).toHaveClass('ds-org-chart__band--lane');
    expect(band(container, 1)).not.toHaveClass('ds-org-chart__band--lane');
    expect(container.querySelectorAll('.ds-org-chart__band-space.has-trunk')).toHaveLength(1);
  });

  it('keeps one band and no lane for one row of departments', () => {
    const { container } = render(rowsChart({ columns: 6 }));
    expect(container.querySelectorAll('[data-band]')).toHaveLength(1);
    expect(band(container, 0)).not.toHaveClass('ds-org-chart__band--lane');
    expect(container.querySelector('.has-trunk')).toBeNull();
    expect(container.querySelectorAll('[data-skill-id="eng-review"]')).toHaveLength(1);
  });

  it('puts "+n more skills" in the last band only', () => {
    const { container } = render(rowsChart());
    expect(band(container, 0).textContent).not.toContain('more skills');
    expect(band(container, 1).textContent).toContain('+4 more skills');
    expect(container.querySelectorAll('.ds-org-pill--more')).toHaveLength(2); // Eli's "+1" and the "+4 more skills"
  });

  it('gives a skill used in several rows one pill per row; hover on one copy lights the others and every role', async () => {
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    const copies = Array.from(container.querySelectorAll<HTMLElement>('[data-skill-id="eng-review"]'));
    expect(copies).toHaveLength(2);
    expect(band(container, 0)).toContainElement(copies[0]!);
    expect(band(container, 1)).toContainElement(copies[1]!);
    expect(container.querySelectorAll('.ds-org-pill.is-lit')).toHaveLength(0);
    await user.hover(copies[1]!);
    expect(copies[0]!).toHaveClass('is-lit');
    expect(copies[1]!).toHaveClass('is-lit');
    for (const id of ['eng', 'des', 'ops']) expect(container.querySelector(`[data-node-id="${id}"]`)).toHaveClass('is-lit');
    expect(container.querySelector('[data-node-id="sup"]')).not.toHaveClass('is-lit');
    expect(container.querySelector('.is-dimmed')).toBeNull();
    await user.unhover(copies[1]!);
    expect(container.querySelectorAll('.ds-org-pill.is-lit')).toHaveLength(0);
  });

  it('lights all copies on keyboard focus too, and lists every role in the tooltip', async () => {
    const user = userEvent.setup();
    const { container } = render(rowsChart());
    const copies = Array.from(container.querySelectorAll<HTMLElement>('[data-skill-id="eng-review"]'));
    act(() => copies[0]!.focus());
    expect(copies[1]!).toHaveClass('is-lit');
    for (const c of copies) {
      const lines = Array.from(c.closest('.ds-tooltip-anchor')!.querySelectorAll('.ds-org-pill__tip-line')).map((l) => l.textContent);
      expect(lines).toEqual(['Needs a check.', 'Used by Sam, Lee, Max and Robin']);
    }
    await user.tab();
    expect(copies[1]!).not.toHaveClass('is-lit');
  });

  describe('links only when lit', () => {
    function mockBoxes() {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const w = this.classList.contains('ds-org-chart__stage') ? 800 : 100;
        return { left: 0, top: 0, right: w, bottom: 40, width: w, height: 40, x: 0, y: 0, toJSON: () => ({}) };
      });
    }
    const skillLinks = (c: HTMLElement) => c.querySelectorAll('.ds-org-chart__link--skill');

    it('draws no skill link at rest, with two rows or one', () => {
      mockBoxes();
      expect(skillLinks(render(rowsChart()).container)).toHaveLength(0);
      expect(skillLinks(render(rowsChart({ columns: 6 })).container)).toHaveLength(0);
    });

    it('lights any pill on hover, shared or not, and draws the links of its set only', async () => {
      mockBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      const release = container.querySelector<HTMLElement>('[data-skill-id="eng-release"]')!;
      await user.hover(release);
      expect(release).toHaveClass('is-lit');
      expect(container.querySelector('[data-node-id="eng"]')).toHaveClass('is-lit');
      expect(skillLinks(container)).toHaveLength(1);
      await user.unhover(release);
      expect(skillLinks(container)).toHaveLength(0);
    });

    it('draws links from every non-chief-of-staff role of a shared skill to its pill in each band', async () => {
      mockBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      await user.hover(container.querySelector<HTMLElement>('[data-skill-id="eng-review"]')!);
      // Sam and Lee in band 0, Max in band 1; the chief of staff uses it too and gets no link.
      expect(container.querySelector('[data-node-id="cos"]')).toHaveClass('is-lit');
      expect(skillLinks(container)).toHaveLength(3);
    });

    it('lights a node, or its count label on focus, with the links of its pills', async () => {
      mockBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      await user.hover(container.querySelector<HTMLElement>('[data-node-id="eng"]')!);
      expect(skillLinks(container)).toHaveLength(2);
      await user.unhover(container.querySelector<HTMLElement>('[data-node-id="eng"]')!);
      expect(skillLinks(container)).toHaveLength(0);
      act(() => container.querySelector<HTMLElement>('[data-skills-for="ops"] button')!.focus());
      expect(skillLinks(container)).toHaveLength(2); // runbook and its copy of the shared review pill
    });

    it('never draws a link from the chief of staff, at rest or lit', async () => {
      mockBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart({ highlight: { nodeId: 'cos' } }));
      expect(container.querySelector('[data-node-id="cos"]')).toHaveClass('is-lit');
      expect(skillLinks(container)).toHaveLength(0);
      await user.hover(container.querySelector<HTMLElement>('[data-skill-id="cos-plan"]')!);
      expect(skillLinks(container)).toHaveLength(0);
    });

    it('has no dimmed-link state and fades links in with the fast duration and the appear easing', () => {
      const css = readFileSync(resolve(__dirname, 'OrgChart.css'), 'utf8');
      expect(css).not.toMatch(/ds-org-chart__link\.is-dimmed/);
      expect(css).toMatch(/\.ds-org-chart__link--skill\s*\{\s*animation:\s*ds-org-link-in var\(--motion-duration-fast\) var\(--motion-easing-appear\)/);
      expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.ds-org-chart__link--skill\s*\{\s*animation:\s*none/);
    });
  });

  it('puts the chief of staff badge on every pill it uses, its own included', () => {
    const { container } = render(rowsChart());
    const badged = Array.from(container.querySelectorAll('[data-pill-id]')).filter((p) => p.querySelector('.ds-org-pill__badge'));
    expect(badged.map((p) => p.getAttribute('data-pill-id'))).toEqual(['cos-plan', 'cos-triage', 'eng-review', 'eng-review@1']);
    expect(screen.getByRole('button', { name: /weekly-plan/ })).toHaveAttribute('aria-description', 'Used by Robin');
  });

  it('starts the tooltip of a plugin skill with "{skill} from {plugin}"', () => {
    const { container } = render(rowsChart());
    const tip = container.querySelector('[data-skill-id="eng-release"]')!.closest('.ds-tooltip-anchor')!.querySelector('[role="tooltip"]')!;
    expect(tip.querySelector('.ds-org-pill__tip-line')).toHaveTextContent(/^release from ship$/);
    const lines = container.querySelector('[data-skill-id="eng-review"]')!.closest('.ds-tooltip-anchor')!.querySelectorAll('.ds-org-pill__tip-line');
    expect(lines[0]).not.toHaveTextContent(' from ');
    expect(container.querySelector('[data-skill-id="eng-review"]')!.closest('.ds-tooltip-anchor')!.querySelector('[role="tooltip"]')!.textContent).not.toMatch(/Used by Robin/);
  });

  describe('band split by width', () => {
    it('cuts in reading order where the two widths are closest', () => {
      expect(orgSplitByWidth([], 8)).toBe(0);
      expect(orgSplitByWidth([100], 8)).toBe(1);
      expect(orgSplitByWidth([100, 100, 100, 100], 8)).toBe(2);
      // By count the cut would be 2 (200 | 380); by width it is 3 (300 | 280).
      expect(orgSplitByWidth([100, 100, 100, 280], 0)).toBe(3);
      expect(orgSplitByWidth([280, 100, 100, 100], 0)).toBe(1);
    });

    it('uses the measured pill widths to split the clusters', () => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const key = this.getAttribute('data-pill-id') ?? this.getAttribute('data-more-key');
        const w = this.classList.contains('ds-org-chart__stage') ? 800 : key === 'eng-review' ? 400 : key ? 60 : 800;
        return { left: 0, top: 0, right: w, bottom: 24, width: w, height: 24, x: 0, y: 0, toJSON: () => ({}) };
      });
      const { container } = render(rowsChart());
      const clusters = band(container, 0).querySelectorAll('.ds-org-chart__cluster');
      const names = (c: Element) => Array.from(c.querySelectorAll('.ds-org-pill__name')).map((p) => p.textContent);
      // By count the cut would be 3 | 2; the wide third pill ("code-review") makes 2 | 3 the closest in width.
      expect(names(clusters[0]!)).toEqual(['weekly-plan', 'inbox-triage']);
      expect(names(clusters[1]!)).toEqual(['code-review', 'release', 'brand-voice']);
    });
  });

  it('counts distinct skills, not copies', () => {
    const { container } = render(rowsChart());
    expect(container.querySelectorAll('[data-pill-id]')).toHaveLength(10);
    expect(orgSkillCount([cosWithSkills, ...twoRowDepartments])).toBe(9);
  });

  describe('keyboard', () => {
    // jsdom has no layout: put each pill at 100 px steps in x and one pill row per band.
    function mockPillBoxes() {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const owner = this.closest('[data-band]');
        const isPill = this.hasAttribute('data-pill-id') && owner;
        const left = isPill ? Array.from(owner.querySelectorAll('[data-pill-id]')).indexOf(this) * 100 : 0;
        const top = isPill ? Number(owner.getAttribute('data-band')) * 100 : 0;
        const w = isPill ? 90 : 800;
        return { left, top, right: left + w, bottom: top + 24, width: w, height: 24, x: left, y: top, toJSON: () => ({}) };
      });
    }

    it('is one group with one tab stop; Left and Right read band by band', async () => {
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      const pills = Array.from(container.querySelectorAll<HTMLElement>('[data-pill-id]'));
      expect(container.querySelectorAll('.ds-org-chart__pills[role="group"]')).toHaveLength(1);
      expect(pills.filter((p) => p.tabIndex === 0)).toHaveLength(1);
      pills[4]!.focus(); // last pill of band 0
      await user.keyboard('{ArrowRight}');
      expect(pills[5]!).toHaveFocus(); // first pill of band 1
      expect(pills.filter((p) => p.tabIndex === 0)).toEqual([pills[5]!]);
      await user.keyboard('{ArrowLeft}');
      expect(pills[4]!).toHaveFocus();
      await user.keyboard('{Home}');
      expect(pills[0]!).toHaveFocus();
      await user.keyboard('{End}');
      expect(pills[9]!).toHaveFocus();
    });

    it('moves Up and Down between pill rows across bands, to the nearest in x', async () => {
      mockPillBoxes();
      const user = userEvent.setup();
      const { container } = render(rowsChart());
      const pills = Array.from(container.querySelectorAll<HTMLElement>('[data-pill-id]'));
      pills[4]!.focus(); // brand-voice, band 0, x 400
      await user.keyboard('{ArrowDown}');
      expect(pills[9]!).toHaveFocus(); // band 1 has five pills: the one at x 400 is the last
      await user.keyboard('{ArrowDown}');
      expect(pills[9]!).toHaveFocus(); // no row below
      await user.keyboard('{ArrowUp}');
      expect(pills[4]!).toHaveFocus(); // x 400 in band 0
      await user.keyboard('{ArrowUp}');
      expect(pills[4]!).toHaveFocus();
    });
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(rowsChart());
    await expectNoA11yViolations(container);
  });
});

describe('OrgChart motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('pops a node that is added after the first paint, and not the nodes that were there', () => {
    const { rerender, container } = render(chart());
    expect(container.querySelector('.ds-org-node.ds-pop')).toBeNull();
    rerender(chart({ departments: [...departments, { ...departments[0]!, id: 'new-dept', name: 'Newcomer' }] }));
    const popped = container.querySelectorAll('.ds-org-node.ds-pop');
    expect(popped).toHaveLength(1);
    expect(popped[0]).toHaveAttribute('data-node-id', 'new-dept');
    expect(container.querySelector('.ds-org-chart__cell.is-new')).not.toBeNull();
  });

  it('keeps a removed node for its exit, inert, and then drops it', () => {
    vi.useFakeTimers();
    const { rerender, container } = render(chart());
    rerender(chart({ departments: departments.slice(1) }));
    const gone = container.querySelector(`[data-node-id="${departments[0]!.id}"]`);
    expect(gone).toHaveClass('is-leaving');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.querySelector(`[data-node-id="${departments[0]!.id}"]`)).toBeNull();
    vi.useRealTimers();
  });

  it('draws no edge animation and no exit under reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    const { rerender, container } = render(chart());
    rerender(chart({ departments: [...departments.slice(1), { ...departments[0]!, id: 'new-dept', name: 'Newcomer' }] }));
    expect(container.querySelector('.ds-org-chart__cell.is-new')).toBeNull();
    expect(container.querySelector('.is-leaving')).toBeNull();
  });
});

describe('OrgChart optional hooks (#42)', () => {
  const skilled = (extra = {}, countLabel: string | null = '2 skills') => {
    const deps: OrgNodeData[] = [
      { ...departments[0]!, skills: { countLabel: countLabel ?? undefined, ariaLabel: countLabel ? '2 for Sam. Open skills.' : undefined, moreLabel: '+2', pills: [{ id: 'a', name: 'code-review' }, { id: 'b', name: 'release' }] } },
      departments[1]!,
    ];
    return chart({ departments: deps, skillsSwitchLabel: 'Show skills', showSkills: true, moreSkillsLabel: '+4 more skills', ...extra });
  };

  it('opens a pill with Enter and Space and passes the pill and its role', async () => {
    const onSkillOpen = vi.fn();
    render(skilled({ onSkillOpen }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    pill.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onSkillOpen).toHaveBeenCalledTimes(2);
    expect(onSkillOpen.mock.calls[0]![0]).toMatchObject({ id: 'a' });
    expect(onSkillOpen.mock.calls[0]![1]).toMatchObject({ id: departments[0]!.id });
  });

  it('opens the pill menu "Actions for {skill}" on right click, the Menu key and Shift+F10', async () => {
    const onSkillMenu = vi.fn();
    const { container } = render(skilled({ onSkillMenu }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    await userEvent.pointer({ keys: '[MouseRight]', target: pill });
    const menu = await screen.findByRole('menu', { name: 'Actions for code-review' });
    const owner = departments[0]!.name;
    expect(within(menu).getAllByRole('menuitem').map((e) => e.textContent)).toEqual(['Open', `Open ${owner}'s skills`, 'Check first']);
    await expectNoA11yViolations(container);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(pill).toHaveFocus();
    await userEvent.keyboard('{ContextMenu}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(onSkillMenu).not.toHaveBeenCalled();
  });

  it('calls onSkillMenu with the action, the pill and its role', async () => {
    const onSkillMenu = vi.fn();
    render(skilled({ onSkillMenu }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    for (const [label, action] of [['Open', 'open'], [`Open ${departments[0]!.name}'s skills`, 'open-role-skills'], ['Check first', 'check-first']] as const) {
      pill.focus();
      await userEvent.keyboard('{ContextMenu}');
      await userEvent.click(await screen.findByRole('menuitem', { name: label }));
      expect(onSkillMenu).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'a' }), expect.objectContaining({ id: departments[0]!.id }), action);
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    }
    expect(onSkillMenu).toHaveBeenCalledTimes(3);
  });

  it('takes the menu texts from skillMenuLabels and opens no menu while onSkillMenu is unset', async () => {
    const { unmount } = render(skilled({ onSkillMenu: vi.fn(), skillMenuLabels: { menu: (n: string) => `Azioni per ${n}`, open: 'Apri', checkFirst: 'Controlla prima' } }));
    screen.getByRole('button', { name: /code-review/ }).focus();
    await userEvent.keyboard('{ContextMenu}');
    const menu = await screen.findByRole('menu', { name: 'Azioni per code-review' });
    expect(within(menu).getByRole('menuitem', { name: 'Apri' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Controlla prima' })).toBeInTheDocument();
    unmount();
    render(skilled());
    screen.getByRole('button', { name: /code-review/ }).focus();
    await userEvent.keyboard('{ContextMenu}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('makes the "+n" pills buttons in the pill group while onMoreSkillsOpen is set', async () => {
    const onMoreSkillsOpen = vi.fn();
    const { container } = render(skilled({ onMoreSkillsOpen }));
    await userEvent.click(screen.getByRole('button', { name: '+2' }));
    expect(onMoreSkillsOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: departments[0]!.id }));
    await userEvent.click(screen.getByRole('button', { name: '+4 more skills' }));
    expect(onMoreSkillsOpen).toHaveBeenLastCalledWith(null);
    expect(container.querySelectorAll('button.ds-org-pill--more')).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it('keeps the "+n" pills plain text while onMoreSkillsOpen is unset', () => {
    const { container } = render(skilled());
    expect(container.querySelectorAll('button.ds-org-pill--more')).toHaveLength(0);
  });

  it('draws no count line when countLabel is absent, and still draws the pills', () => {
    const { container } = render(skilled({}, null));
    expect(container.querySelector(`[data-skills-for="${departments[0]!.id}"]`)).toBeNull();
    expect(container.querySelector(`[data-skills-for="${departments[1]!.id}"]`)).not.toBeNull();
    expect(screen.getByRole('button', { name: /code-review/ })).toBeInTheDocument();
  });

  it('draws no count line when the node has no skills prop at all (skills not read)', () => {
    const deps: OrgNodeData[] = departments.map((d) => ({ ...d, skills: undefined }));
    const { container } = render(chart({ departments: deps }));
    expect(container.querySelector('[data-skills-for]')).toBeNull();
    expect(container.querySelector('.ds-org-node.has-skills')).toBeNull();
  });

  it('opens the node menu on right click and on the Menu key', async () => {
    const deps: OrgNodeData[] = [{ ...departments[0]!, menu: [{ id: 'rename', label: 'Rename', onSelect: () => undefined }] }, departments[1]!];
    render(chart({ departments: deps }));
    const node = screen.getByRole('treeitem', { name: new RegExp(`^${departments[0]!.name}`) });
    await userEvent.pointer({ keys: '[MouseRight]', target: node });
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    node.focus();
    await userEvent.keyboard('{ContextMenu}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('makes the node avatar a button that does not activate the node', async () => {
    const onAvatarClick = vi.fn();
    const onActivate = vi.fn();
    const deps: OrgNodeData[] = [{ ...departments[0]!, onAvatarClick, avatarLabel: 'Open the look' }, departments[1]!];
    render(chart({ departments: deps, onActivate }));
    await userEvent.click(screen.getByRole('button', { name: 'Open the look' }));
    expect(onAvatarClick).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('onSkillHighlight reports a pill on hover and focus, and null on leave', async () => {
    const onSkillHighlight = vi.fn();
    render(skilled({ onSkillHighlight }));
    const pill = screen.getByRole('button', { name: /code-review/ });
    await userEvent.hover(pill);
    expect(onSkillHighlight).toHaveBeenLastCalledWith(expect.objectContaining({ pill: expect.objectContaining({ id: 'a' }), owner: expect.objectContaining({ id: departments[0]!.id }) }));
    await userEvent.unhover(pill);
    expect(onSkillHighlight).toHaveBeenLastCalledWith(null);
  });

  it('lookProblem draws a warning line and joins the node name', () => {
    render(chart({ departments: [{ ...departments[0]!, lookProblem: 'The look could not be read' }, departments[1]!] }));
    expect(screen.getByText('The look could not be read')).toBeInTheDocument();
    expect(screen.getByRole('treeitem', { name: /The look could not be read/ })).toBeInTheDocument();
  });

  it('staleError as an object adds a fix action; a string stays plain', async () => {
    const onAction = vi.fn();
    const { rerender } = render(chart({ staleError: 'Could not read the file.' }));
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    rerender(chart({ staleError: { text: 'Could not read the file.', actionLabel: 'Try again', onAction } }));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('cosBadgeOnSharedOnly draws the badge on the chief of staff pills only when another role shares the skill', () => {
    const cosSkilled: OrgNodeData = {
      ...cos,
      skills: { pills: [{ id: 'own', name: 'own-skill', usedByCosLabel: 'Used by Robin' }, { id: 'shared', name: 'shared-skill', usedByCosLabel: 'Used by Robin', alsoUsedBy: [departments[0]!.id] }] },
    };
    const props = { cos: cosSkilled, skillsSwitchLabel: 'Show skills', showSkills: true };
    const { container, rerender } = render(chart(props));
    const badged = () => Array.from(container.querySelectorAll('[data-pill-id]')).filter((p) => p.querySelector('.ds-org-pill__badge')).map((p) => p.textContent);
    expect(badged().some((t) => t?.includes('own-skill'))).toBe(true);
    rerender(chart({ ...props, cosBadgeOnSharedOnly: true }));
    expect(badged().some((t) => t?.includes('own-skill'))).toBe(false);
    expect(badged().some((t) => t?.includes('shared-skill'))).toBe(true);
  });
});

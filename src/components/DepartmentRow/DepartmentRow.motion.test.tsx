import { act, render } from '@testing-library/react';
import { DepartmentList, DepartmentRow } from './DepartmentRow';
import { Banner } from '../Banner/Banner';
import { OrgRail } from '../OrgRail/OrgRail';

const reduced = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query, addEventListener() {}, removeEventListener() {} }));

const rows = (names: string[], working?: string) =>
  names.map((name) => <DepartmentRow key={name} name={name} role="Role" working={name === working} workingLabel="Working" />);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('list motion (DepartmentList)', () => {
  it('staggers the first rows, at most 6 slots, and breathes the working Dot', () => {
    reduced(false);
    const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const { container, getByRole } = render(<DepartmentList label="Departments">{rows(names, 'b')}</DepartmentList>);
    const slots = Array.from(container.querySelectorAll<HTMLElement>('li.ds-enter')).map((li) => li.style.getPropertyValue('--ds-stagger-index'));
    expect(slots).toEqual(['0', '1', '2', '3', '4', '5', '6', '6']);
    expect(getByRole('img', { name: 'Working' })).toHaveClass('ds-live-halo');
  });

  it('sets no stagger under reduced motion', () => {
    reduced(true);
    const { container } = render(<DepartmentList label="Departments">{rows(['a', 'b', 'c'])}</DepartmentList>);
    container.querySelectorAll<HTMLElement>('li').forEach((li) => expect(li.style.getPropertyValue('--ds-stagger-index')).toBe(''));
  });

  it('keeps a removed row for its exit, inert, and then closes the gap', () => {
    reduced(false);
    vi.useFakeTimers();
    const { container, rerender } = render(<DepartmentList label="Departments">{rows(['a', 'b', 'c'])}</DepartmentList>);
    rerender(<DepartmentList label="Departments">{rows(['a', 'c'])}</DepartmentList>);
    const items = container.querySelectorAll('li');
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveClass('ds-list-leave');
    expect(items[1]).toHaveAttribute('inert');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });

  it('drops a removed row at once under reduced motion', () => {
    reduced(true);
    const { container, rerender } = render(<DepartmentList label="Departments">{rows(['a', 'b'])}</DepartmentList>);
    rerender(<DepartmentList label="Departments">{rows(['a'])}</DepartmentList>);
    expect(container.querySelectorAll('li')).toHaveLength(1);
  });
});

describe('Banner presence', () => {
  it('stays for its exit, inert, then unmounts', () => {
    reduced(false);
    vi.useFakeTimers();
    const { container, rerender } = render(<Banner>Offline</Banner>);
    rerender(<Banner open={false}>Offline</Banner>);
    expect(container.querySelector('.ds-banner')).toHaveClass('is-leaving');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.querySelector('.ds-banner')).toBeNull();
  });
});

describe('Org rail count', () => {
  it('pops a tile count when it rises', () => {
    reduced(false);
    const org = (waiting: number) => [{ id: 'o', name: 'Harbor Studio', waiting }];
    const { container, rerender } = render(<OrgRail orgs={org(1)} />);
    expect(container.querySelector('.ds-badge.is-popping')).toBeNull();
    rerender(<OrgRail orgs={org(3)} />);
    expect(container.querySelector('.ds-badge.is-popping')).not.toBeNull();
  });
});

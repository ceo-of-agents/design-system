import { useId } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { LoadingView } from '../LoadingView/LoadingView';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Select } from '../Select/Select';
import { Tab, TabList, Tabs } from '../Tabs/Tabs';
import { TextInput } from '../TextInput/TextInput';

export interface SkillsFilterOption {
  id: string;
  label: string;
  /** The count after the label. */
  count?: number;
  checked?: boolean;
  /** A parent with some children chosen (`aria-checked="mixed"`). */
  mixed?: boolean;
  /** Indents the option under its parent (a plugin under Plugins). */
  child?: boolean;
  /** A small icon button at the end of the option's line, outside the checkbox so pressing it does not toggle the filter ("Open Plugins"). */
  action?: { label: string; icon: IconName; onClick: () => void };
}

export interface SkillsFilterGroup {
  id: string;
  /** The legend, in sentence case. */
  legend: string;
  /** `checkbox` lists several choices; `radio` one. */
  kind: 'checkbox' | 'radio';
  options: SkillsFilterOption[];
  /** The chosen option id of a `radio` group. */
  value?: string;
}

export interface SkillsAreaProps {
  /** The dialog's accessible name ("Skills"). */
  label: string;
  title: string;
  /** "Back to app" in the list view, "All skills" in the detail view. */
  backLabel: string;
  onBack: () => void;
  /** "Personal area: your Claude account {email}". */
  accountLine?: string;
  /** The muted line under the strip ("Your personal skills follow this account. …"). */
  followNote?: string;
  searchLabel: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  /** The strip's one filled button, "Add skill", and the five items of its menu. */
  addLabel: string;
  addMenuLabel: string;
  addItems: MenuEntry[];
  filtersLabel: string;
  filters: SkillsFilterGroup[];
  onFilterChange?: (groupId: string, optionId: string, checked: boolean) => void;
  clearFiltersLabel: string;
  onClearFilters?: () => void;
  tabsLabel: string;
  tabs: { id: string; label: string }[];
  tab: string;
  onTabChange: (id: string) => void;
  /** Polite count ("12 skills"). */
  countText: string;
  sortLabel: string;
  sortOptions: { value: string; label: string }[];
  sort: string;
  onSortChange?: (value: string) => void;
  /** Hides the sort control. */
  sortHidden?: boolean;
  /** Plates above the list: banners for a source error or an account problem. */
  notices?: ReactNode;
  /** Skeleton rows while the list loads. */
  loading?: boolean;
  loadingLabel?: string;
  /** Shown instead of the list when nothing matches. */
  empty?: { text: string; actionLabel?: string; onAction?: () => void };
  /** The list: a `SkillsList` of `SkillsRow`s. */
  children?: ReactNode;
}

/** The full-window Skills view: strip, filter column, tabs, toolbar and the list. The strip's one filled button is Add skill. */
export function SkillsArea({
  label,
  title,
  backLabel,
  onBack,
  accountLine,
  followNote,
  searchLabel,
  search,
  onSearchChange,
  addLabel,
  addMenuLabel,
  addItems,
  filtersLabel,
  filters,
  onFilterChange,
  clearFiltersLabel,
  onClearFilters,
  tabsLabel,
  tabs,
  tab,
  onTabChange,
  countText,
  sortLabel,
  sortOptions,
  sort,
  onSortChange,
  sortHidden = false,
  notices,
  loading = false,
  loadingLabel = '',
  empty,
  children,
}: SkillsAreaProps) {
  const sortId = useId();
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="ds-skills-area">
      <header className="ds-skills-area__strip">
        <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onBack}>
          {backLabel}
        </Button>
        <h2 className="ds-skills-area__heading">{title}</h2>
        {accountLine ? <span className="ds-skills-area__account">{accountLine}</span> : null}
        <TextInput variant="search" size="sm" className="ds-skills-area__search" aria-label={searchLabel} placeholder={searchLabel} value={search ?? ''} onChange={(event) => onSearchChange?.(event.target.value)} />
        <Menu
          label={addMenuLabel}
          items={addItems}
          align="end"
          trigger={
            <Button variant="primary" leadingIcon={<Icon name="plus" size={16} />}>
              {addLabel}
            </Button>
          }
        />
      </header>
      {followNote ? <p className="ds-skills-area__follow">{followNote}</p> : null}
      <div className="ds-skills-area__body">
        <aside aria-label={filtersLabel} className="ds-skills-area__filters">
          {filters.map((group) => (
            <fieldset key={group.id} className="ds-skills-area__group">
              <legend>{group.legend}</legend>
              {group.kind === 'radio' ? (
                <RadioGroup name={group.id} value={group.value} aria-label={group.legend} onValueChange={(value) => onFilterChange?.(group.id, value, true)}>
                  {group.options.map((option) => (
                    <Radio key={option.id} value={option.id} label={option.label} />
                  ))}
                </RadioGroup>
              ) : (
                group.options.map((option) => (
                  <div key={option.id} className={option.child ? 'ds-skills-area__option is-child' : 'ds-skills-area__option'}>
                    <Checkbox
                      label={option.label}
                      checked={Boolean(option.checked)}
                      indeterminate={option.mixed}
                      onChange={(event) => onFilterChange?.(group.id, option.id, event.target.checked)}
                    />
                    {option.count !== undefined ? <span className="ds-skills-area__count">{option.count}</span> : null}
                    {option.action ? (
                      <IconButton size="xs" label={option.action.label} onClick={option.action.onClick}>
                        <Icon name={option.action.icon} size={12} />
                      </IconButton>
                    ) : null}
                  </div>
                ))
              )}
            </fieldset>
          ))}
          <Button variant="ghost" onClick={onClearFilters}>
            {clearFiltersLabel}
          </Button>
        </aside>
        <main className="ds-skills-area__main">
          <Tabs variant="underline" value={tab} onValueChange={onTabChange}>
            <TabList aria-label={tabsLabel}>
              {tabs.map((item) => (
                <Tab key={item.id} value={item.id}>
                  {item.label}
                </Tab>
              ))}
            </TabList>
          </Tabs>
          <div className="ds-skills-area__toolbar">
            <span role="status" aria-live="polite" className="ds-skills-area__total">
              {loading ? '' : countText}
            </span>
            {sortHidden ? null : (
            <Select id={sortId} size="sm" aria-label={sortLabel} value={sort} onChange={(event) => onSortChange?.(event.target.value)}>
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            )}
          </div>
          {notices}
          {loading ? (
            <LoadingView layout="rows" label={loadingLabel} />
          ) : empty ? (
            <div className="ds-skills-area__empty">
              <p>{empty.text}</p>
              {empty.actionLabel ? (
                <Button variant="quiet" onClick={empty.onAction}>
                  {empty.actionLabel}
                </Button>
              ) : null}
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}

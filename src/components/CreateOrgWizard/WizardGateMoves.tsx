import { Button } from '../Button/Button';
import { FormField } from '../FormField/FormField';
import { IconButton } from '../IconButton/IconButton';
import { Icon } from '../Icon/Icon';
import { Select } from '../Select/Select';

export interface GateMove {
  id: string;
  /** The chosen action id ("" while empty). */
  action: string;
  /** The chosen tier ("" while empty). */
  tier: string;
}

export interface WizardGateMovesProps {
  /** One row per move. */
  rows: GateMove[];
  onChange: (rows: GateMove[]) => void;
  /** Label and empty first option of the action select ("Action", "Choose an action"). */
  actionLabel: string;
  actionPlaceholder: string;
  actions: { value: string; label: string }[];
  /** Label and empty first option of the tier select ("Approval", "Choose how it is approved"). */
  tierLabel: string;
  tierPlaceholder: string;
  tiers: { value: string; label: string }[];
  /** "Add a move". */
  addLabel: string;
  /** Accessible name of a row's remove button, given the 1-based row number ("Remove move 2"). */
  removeLabel: (position: number) => string;
  /** Makes new row ids; defaults to a counter. */
  newId?: () => string;
}

let counter = 0;
const defaultId = () => `move-${(counter += 1)}`;

/**
 * Several gate moves, each an action and the tier it moves to. Controlled: `rows` and `onChange`. Use it in the
 * "Change some of them" state when more than one action changes; `WizardGateChanges` stays the two-select form.
 */
export function WizardGateMoves({ rows, onChange, actionLabel, actionPlaceholder, actions, tierLabel, tierPlaceholder, tiers, addLabel, removeLabel, newId = defaultId }: WizardGateMovesProps) {
  const update = (id: string, patch: Partial<GateMove>) => onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  return (
    <div className="ds-wizard-moves">
      {rows.map((row, index) => (
        <div key={row.id} className="ds-wizard-moves__row">
          <FormField label={actionLabel}>
            {(control) => (
              <Select {...control} value={row.action} onChange={(event) => update(row.id, { action: event.target.value })}>
                <option value="">{actionPlaceholder}</option>
                {actions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label={tierLabel}>
            {(control) => (
              <Select {...control} value={row.tier} onChange={(event) => update(row.id, { tier: event.target.value })}>
                <option value="">{tierPlaceholder}</option>
                {tiers.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <IconButton label={removeLabel(index + 1)} size="sm" onClick={() => onChange(rows.filter((item) => item.id !== row.id))}>
            <Icon name="close" size={16} />
          </IconButton>
        </div>
      ))}
      <div>
        <Button variant="quiet" size="sm" leadingIcon={<Icon name="plus" size={16} />} onClick={() => onChange([...rows, { id: newId(), action: '', tier: '' }])}>
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

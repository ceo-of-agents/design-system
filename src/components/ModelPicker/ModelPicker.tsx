import { forwardRef, useEffect, useState } from 'react';
import type { ButtonHTMLAttributes, ReactElement } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Menu } from '../Menu/Menu';
import type { MenuEntry, MenuItemData } from '../Menu/Menu';
import { Tooltip } from '../Tooltip/Tooltip';
import { useIsTruncated } from '../_internal/truncation';
import { cx } from '../_internal/refs';

export interface ModelOption {
  /** What `value` and `onModelChange` use. It is never shown. */
  id: string;
  /** The name, shown as given. */
  name: string;
  /** One or two lines under the name. Without it the row is one line. */
  description?: string;
  /** Lists it in the "More models" submenu instead of the main list. */
  more?: boolean;
  /** The default: its row carries `labels.orgDefault`, and it shows when `value` is not set. */
  isDefault?: boolean;
  /** A model in use that the list does not hold: a last row described by `labels.outside`, only while it is the value. */
  outside?: boolean;
}

export interface EffortOption {
  value: string;
  label: string;
  /** The default level: its row carries `labels.effortDefault`. */
  isDefault?: boolean;
}

export type ModelPickerStatus = 'ready' | 'loading' | 'failed';
export type ModelPickerVariant = 'chat' | 'field';

export interface ModelPickerLabels {
  /** Accessible name of the trigger and of the menu. `effort` is undefined when the trigger shows none. */
  trigger: (model: string, effort?: string) => string;
  /** Name of the group of models. */
  modelGroup: string;
  /** The Effort row, its submenu and its group. */
  effort: string;
  /** The "More models" row and its submenu. */
  more: string;
  /** Words after the name of the default model. */
  orgDefault: string;
  /** Words after the name of the default effort level. */
  effortDefault: string;
  /** Description of a model that the list does not hold. */
  outside: string;
  /** The row shown while the list is read. */
  loading: string;
  /** The line shown when the list could not be read. */
  failed: string;
  /** The retry row under that line. */
  retry: string;
  /** Said politely to a screen reader after a choice. */
  changed: (model: string, effort?: string) => string;
}

export interface ModelPickerProps {
  /** The models, in the order to show. It must hold the current model, also while loading. */
  models: ModelOption[];
  /** The `id` of the current model. Not set (a new chat): the default model. */
  value?: string;
  /** The effort levels of the current model. Absent or empty: no Effort row and no effort in the trigger. */
  efforts?: EffortOption[];
  /** The current effort level. Not set: the default level. */
  effort?: string;
  /** State of the list. Default `ready`. */
  status?: ModelPickerStatus;
  /** A model was chosen. Choosing the one with `isDefault` should follow the default again, not pin it. */
  onModelChange: (id: string, model: ModelOption) => void;
  /** An effort level was chosen. Choosing the one with `isDefault` should follow the default again. */
  onEffortChange?: (value: string, effort: EffortOption) => void;
  /** The retry row was pressed (`failed`). The menu stays open. */
  onRetry?: () => void;
  disabled?: boolean;
  /**
   * `chat` (default): a quiet button with model and effort. `field`: the width and look of a setting control, the model
   * only, with no Effort row.
   */
  variant?: ModelPickerVariant;
  /** Every visible and spoken string. */
  labels: ModelPickerLabels;
  /** Initial open state of the menu. For documentation and tests. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Id of the trigger, for a form label. */
  id?: string;
  /** Describes the trigger (the note of a setting row). */
  'aria-describedby'?: string;
  /** Extra class on the element that wraps the trigger. */
  className?: string;
}

interface TriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant: ModelPickerVariant;
  model: string;
  effortLabel?: string;
}

/** The button of the picker. A model name that is cut shows in full in a tooltip, unless the menu is open. */
const PickerTrigger = forwardRef<HTMLButtonElement, TriggerProps>(function PickerTrigger(
  { variant, model, effortLabel, className, ...rest },
  ref,
) {
  const [name, setName] = useState<HTMLSpanElement | null>(null);
  const truncated = useIsTruncated(name, model);
  const content: ReactElement = (
    <>
      <span ref={setName} className="ds-model-picker__name">
        {model}
      </span>
      {effortLabel ? <> <span className="ds-model-picker__effort">{effortLabel}</span></> : null}
      <Icon name="chevron-down" size={12} className="ds-model-picker__chevron" />
    </>
  );
  const open = rest['aria-expanded'] === true || rest['aria-expanded'] === 'true';
  return (
    <Tooltip content={model} forceOpen={truncated && !open ? undefined : false} className="ds-model-picker__anchor">
      {variant === 'field' ? (
        <button {...rest} ref={ref} type="button" className={cx('ds-input', 'ds-model-picker__trigger', 'ds-model-picker__trigger--field', className)}>
          {content}
        </button>
      ) : (
        <Button {...rest} ref={ref} variant="quiet" size="sm" className={cx('ds-model-picker__trigger', className)}>
          {content}
        </Button>
      )}
    </Tooltip>
  );
});

/**
 * One control for the model and its effort level: a trigger that shows both and a menu of models as radio items, with
 * an Effort submenu and a "More models" submenu. It only presents what it is given.
 */
export function ModelPicker({
  models,
  value,
  efforts,
  effort,
  status = 'ready',
  onModelChange,
  onEffortChange,
  onRetry,
  disabled = false,
  variant = 'chat',
  labels,
  defaultOpen = false,
  onOpenChange,
  id,
  'aria-describedby': describedBy,
  className,
}: ModelPickerProps) {
  const [open, setOpen] = useState(defaultOpen);
  // The choice waiting to be announced, until the props show it.
  const [choice, setChoice] = useState<{ model?: string; effort?: string } | null>(null);
  const [said, setSaid] = useState('');

  const unique = models.filter((model, index) => models.findIndex((other) => other.id === model.id) === index);
  const current = unique.find((model) => model.id === value) ?? (value === undefined ? unique.find((model) => model.isDefault) : undefined);
  const levels = variant === 'field' ? [] : (efforts ?? []);
  const level = levels.find((option) => option.value === effort) ?? (effort === undefined ? levels.find((option) => option.isDefault) : undefined);
  const name = current?.name ?? '';
  const effortLabel = level?.label;

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (next) setSaid('');
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    if (!choice) return;
    if ((choice.model !== undefined && choice.model !== current?.id) || (choice.effort !== undefined && choice.effort !== level?.value)) return;
    setSaid(labels.changed(name, effortLabel));
    setChoice(null);
  }, [choice, current?.id, level?.value, name, effortLabel, labels]);

  const modelItem = (model: ModelOption): MenuItemData => ({
    id: `model:${model.id}`,
    className: 'ds-model-picker__option',
    label: model.name,
    mark: model.isDefault ? labels.orgDefault : undefined,
    // A list that could not be read gives names only.
    description: model.outside ? labels.outside : status === 'failed' ? undefined : model.description,
    checked: model.id === current?.id,
    onSelect: () => {
      setChoice({ model: model.id });
      onModelChange(model.id, model);
    },
  });

  const listed = unique.filter((model) => !model.outside && (status !== 'loading' || model === current));
  const main = [
    ...listed.filter((model) => status !== 'ready' || !model.more),
    ...unique.filter((model) => model.outside && model === current),
  ];
  const more = status === 'ready' ? listed.filter((model) => model.more) : [];

  const entries: MenuEntry[] = [];
  if (status === 'failed') {
    entries.push({ id: 'failed', note: labels.failed });
    entries.push({ id: 'retry', label: labels.retry, icon: 'sync', keepOpen: true, onSelect: onRetry });
    entries.push({ separator: true, id: 'after-failed' });
  }
  if (main.length) entries.push({ id: 'models', group: labels.modelGroup, items: main.map(modelItem) });
  if (status === 'loading') entries.push({ id: 'loading', note: labels.loading, busy: true });
  if (levels.length) {
    entries.push({ separator: true, id: 'before-effort' });
    entries.push({
      id: 'effort',
      label: labels.effort,
      value: effortLabel,
      submenu: {
        label: labels.effort,
        width: 'sm',
        items: [
          {
            id: 'efforts',
            group: labels.effort,
            items: levels.map((option) => ({
              id: `effort:${option.value}`,
              label: option.label,
              mark: option.isDefault ? labels.effortDefault : undefined,
              checked: option === level,
              onSelect: () => {
                setChoice({ effort: option.value });
                onEffortChange?.(option.value, option);
              },
            })),
          },
        ],
      },
    });
  }
  if (more.length) {
    const inside = current && more.includes(current) ? current : undefined;
    entries.push({ separator: true, id: 'before-more' });
    entries.push({
      id: 'more',
      label: labels.more,
      value: inside?.name,
      autoFocus: Boolean(inside),
      submenu: { label: labels.more, width: 'md', items: [{ id: 'more-models', group: labels.modelGroup, items: more.map(modelItem) }] },
    });
  }

  const triggerName = labels.trigger(name, effortLabel);

  return (
    <span className={cx('ds-model-picker', `ds-model-picker--${variant}`, className)}>
      <Menu
        label={triggerName}
        items={entries}
        open={open && !disabled}
        onOpenChange={changeOpen}
        align="end"
        placement="above"
        width="md"
        trigger={
          <PickerTrigger
            variant={variant}
            model={name}
            effortLabel={effortLabel}
            id={id}
            disabled={disabled}
            aria-label={triggerName}
            aria-describedby={describedBy}
          />
        }
      />
      <span role="status" className="ds-visually-hidden">
        {said}
      </span>
    </span>
  );
}

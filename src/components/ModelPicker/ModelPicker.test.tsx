import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Dialog } from '../Dialog/Dialog';
import { expectNoA11yViolations } from '../_internal/axe';
import { ModelPicker } from './ModelPicker';
import type { ModelOption, ModelPickerLabels, ModelPickerProps } from './ModelPicker';

const labels: ModelPickerLabels = {
  trigger: (model, effort) => (effort ? `Model and effort: ${model}, ${effort}` : `Model: ${model}`),
  modelGroup: 'Model',
  effort: 'Effort',
  more: 'More models',
  orgDefault: 'Org default',
  effortDefault: 'Default',
  outside: 'Not in the current list',
  loading: 'Loading models…',
  failed: 'The model list could not be read.',
  retry: 'Try again',
  changed: (model, effort) => `${[model, effort].filter(Boolean).join(', ')}. Applies from your next message`,
};

const models: ModelOption[] = [
  { id: 'a', name: 'Model A 2', description: 'For the hardest work' },
  { id: 'b', name: 'Model B 2', description: 'For everyday work', isDefault: true },
  { id: 'c', name: 'Model C 2', description: 'Fast answers' },
  { id: 'old', name: 'Model A 1', description: 'An earlier one', more: true },
  { id: 'older', name: 'Model B 1', more: true },
];
const efforts = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium', isDefault: true },
  { value: 'high', label: 'High' },
];

const onModelChange = vi.fn();
const onEffortChange = vi.fn();
beforeEach(() => {
  onModelChange.mockClear();
  onEffortChange.mockClear();
});

function Harness(props: Partial<ModelPickerProps>) {
  const [value, setValue] = useState(props.value);
  const [effort, setEffort] = useState(props.effort);
  return (
    <div>
      <ModelPicker
        models={models}
        efforts={efforts}
        labels={labels}
        {...props}
        value={value}
        effort={effort}
        onModelChange={(id, model) => {
          onModelChange(id, model);
          setValue(id);
        }}
        onEffortChange={(next, option) => {
          onEffortChange(next, option);
          setEffort(next);
        }}
      />
      <button type="button">After</button>
    </div>
  );
}

const trigger = () => screen.getByRole('button', { name: /^Model/ });
const menu = (name?: string) => screen.queryByRole('menu', name ? { name } : undefined);
const radios = (container: HTMLElement) => within(container).getAllByRole('menuitemradio');
const checkedIn = (container: HTMLElement) => radios(container).filter((item) => item.getAttribute('aria-checked') === 'true');
const row = (name: RegExp) => screen.getByRole('menuitem', { name });
const radio = (name: RegExp) => screen.getByRole('menuitemradio', { name });
const main = () => screen.getAllByRole('menu')[0]!;
const sub = () => screen.getAllByRole('menu')[1]!;

async function openByKey(props: Partial<ModelPickerProps> = {}, key = '{Enter}') {
  const user = userEvent.setup();
  render(<Harness {...props} />);
  trigger().focus();
  await user.keyboard(key);
  return user;
}

describe('ModelPicker trigger', () => {
  it('shows the model and the effort and names both', () => {
    render(<Harness />);
    expect(trigger()).toHaveAccessibleName('Model and effort: Model B 2, Medium');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveTextContent('Model B 2 Medium');
    expect(trigger()).toHaveClass('ds-button--quiet', 'ds-button--sm');
  });

  it('shows the default model when there is no value, and the given one otherwise', () => {
    const { rerender } = render(<ModelPicker models={models} labels={labels} onModelChange={onModelChange} />);
    expect(trigger()).toHaveAccessibleName('Model: Model B 2');
    rerender(<ModelPicker models={models} value="c" efforts={[]} labels={labels} onModelChange={onModelChange} />);
    expect(trigger()).toHaveAccessibleName('Model: Model C 2');
    expect(trigger()).not.toHaveTextContent('Medium');
  });

  it('is disabled while handing over and closes an open menu', async () => {
    const { rerender } = render(<ModelPicker models={models} labels={labels} onModelChange={onModelChange} defaultOpen />);
    expect(menu()).toBeInTheDocument();
    rerender(<ModelPicker models={models} labels={labels} onModelChange={onModelChange} defaultOpen disabled />);
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toBeDisabled();
  });

  it('gives the full name in a tooltip only when it is cut', async () => {
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400);
    const user = userEvent.setup({ delay: null });
    render(<Harness />);
    await user.tab();
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Model B 2'));
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    scroll.mockRestore();
  });

  it('has no tooltip when the name fits', async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness />);
    await user.tab();
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('ModelPicker menu', () => {
  it('lists the main models as radio items in a named group, with one check, and marks the default in its name', async () => {
    await openByKey({ value: 'a' });
    expect(menu()).toHaveAccessibleName('Model and effort: Model A 2, Medium');
    const group = screen.getByRole('group', { name: 'Model' });
    expect(radios(group).map((item) => item.dataset['label'])).toEqual(['Model A 2', 'Model B 2', 'Model C 2']);
    expect(checkedIn(group)).toHaveLength(1);
    expect(radio(/Model B 2/)).toHaveAccessibleName('Model B 2 Org default');
    expect(radio(/Model B 2/)).toHaveAccessibleDescription('For everyday work');
    expect(row(/Effort/)).toHaveAccessibleName('Effort Medium');
    expect(row(/Effort/)).toHaveAttribute('aria-haspopup', 'menu');
    expect(row(/Effort/)).toHaveAttribute('aria-expanded', 'false');
    expect(row(/More models/)).toHaveAccessibleName('More models');
  });

  it.each([['{Enter}'], [' '], ['{ArrowDown}']])('opens with %j and focuses the checked model', async (key) => {
    await openByKey({ value: 'c' }, key);
    expect(radio(/Model C 2/)).toHaveFocus();
  });

  it('moves with Up, Down, Home, End and type-ahead, and returns on Escape', async () => {
    const user = await openByKey();
    await user.keyboard('{ArrowDown}');
    expect(radio(/Model C 2/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(row(/Effort/)).toHaveFocus();
    await user.keyboard('{ArrowUp}{Home}');
    expect(radio(/Model A 2/)).toHaveFocus();
    await user.keyboard('{End}');
    expect(row(/More models/)).toHaveFocus();
    await user.keyboard('e');
    expect(row(/Effort/)).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });

  it('closes on Tab and moves on', async () => {
    const user = await openByKey();
    await user.tab();
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it.each([['{ArrowRight}'], ['{Enter}'], [' ']])('opens the Effort submenu with %j on its checked level', async (key) => {
    const user = await openByKey({ effort: 'high' });
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.keyboard(key);
    expect(row(/Effort/)).toHaveAttribute('aria-expanded', 'true');
    expect(row(/Effort/)).toHaveAttribute('aria-controls', sub().id);
    expect(sub()).toHaveAccessibleName('Effort');
    expect(sub()).toHaveClass('ds-menu--sm');
    expect(within(sub()).getByRole('group', { name: 'Effort' })).toBeInTheDocument();
    expect(radio(/High/)).toHaveFocus();
    expect(checkedIn(sub())).toHaveLength(1);
    expect(radio(/Medium/)).toHaveAccessibleName('Medium Default');
  });

  it.each([['{ArrowLeft}'], ['{Escape}']])('goes back to its row with %j, and Escape then closes the menu', async (key) => {
    const user = await openByKey();
    await user.keyboard('{End}{ArrowRight}');
    expect(radio(/Model A 1/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(radio(/Model B 1/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(radio(/Model A 1/)).toHaveFocus();
    await user.keyboard(key);
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(row(/More models/)).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });

  it('applies a model with Enter, closes, returns focus and says it', async () => {
    const user = await openByKey();
    await user.keyboard('{Home}{Enter}');
    expect(onModelChange).toHaveBeenCalledWith('a', models[0]);
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Model A 2, Medium. Applies from your next message');
  });

  it('applies a level from the submenu, closes both and says it', async () => {
    const user = await openByKey();
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}{ArrowDown}{Enter}');
    expect(onEffortChange).toHaveBeenCalledWith('high', efforts[2]);
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveTextContent('Model B 2 High');
    expect(screen.getByRole('status')).toHaveTextContent('Model B 2, High. Applies from your next message');
  });

  it('closes from a submenu on Tab', async () => {
    const user = await openByKey();
    await user.keyboard('{End}{ArrowRight}');
    await user.tab();
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('opens a submenu on hover only after the delay, without moving focus, and closes it for another row', () => {
    vi.useFakeTimers();
    render(<Harness defaultOpen />);
    const focused = document.activeElement;
    fireEvent.mouseEnter(row(/Effort/));
    act(() => void vi.advanceTimersByTime(199));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    expect(document.activeElement).toBe(focused);
    // Crossing another row on the way into the submenu does not close it.
    fireEvent.mouseEnter(row(/More models/));
    act(() => void vi.advanceTimersByTime(100));
    fireEvent.mouseLeave(row(/More models/));
    fireEvent.mouseEnter(sub());
    act(() => void vi.advanceTimersByTime(400));
    expect(sub()).toHaveAccessibleName('Effort');
    fireEvent.mouseEnter(radio(/Model A 2/));
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    fireEvent.mouseEnter(row(/Effort/));
    fireEvent.mouseLeave(row(/Effort/));
    act(() => void vi.advanceTimersByTime(400));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    vi.useRealTimers();
  });

  it('opens a submenu on click and keeps the menu open on a press inside it', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(trigger());
    await user.click(row(/More models/));
    expect(sub()).toHaveAccessibleName('More models');
    expect(sub()).toHaveClass('ds-menu--md');
    await user.click(radio(/Model B 1/));
    expect(onModelChange).toHaveBeenCalledWith('older', models[4]);
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
  });

  it('closes on a press outside', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(trigger());
    await user.click(screen.getByRole('button', { name: 'After' }));
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
  });
});

describe('ModelPicker states and fallbacks', () => {
  it('shows the current model of More models in its row, focused, with the check inside', async () => {
    const user = await openByKey({ value: 'old' });
    expect(row(/More models/)).toHaveAccessibleName('More models Model A 1');
    expect(row(/More models/)).toHaveFocus();
    expect(checkedIn(main())).toHaveLength(0);
    await user.keyboard('{ArrowRight}');
    expect(radio(/Model A 1/)).toHaveFocus();
    expect(checkedIn(sub())).toHaveLength(1);
  });

  it('V2a: without descriptions the rows are one line', async () => {
    await openByKey({ models: models.map((model) => ({ ...model, description: undefined })) });
    for (const item of radios(main())) {
      expect(item).not.toHaveClass('ds-menu__item--rich');
      expect(item.querySelector('.ds-menu__desc')).toBeNull();
    }
  });

  it('V2b: without a split there is no More models row', async () => {
    await openByKey({ models: models.map((model) => ({ ...model, more: undefined })) });
    expect(radios(main())).toHaveLength(5);
    expect(screen.queryByRole('menuitem', { name: /More models/ })).not.toBeInTheDocument();
  });

  it('has no Effort row and no effort in the trigger without levels', async () => {
    await openByKey({ efforts: undefined });
    expect(screen.queryByRole('menuitem', { name: /Effort/ })).not.toBeInTheDocument();
    expect(trigger()).toHaveAccessibleName('Model: Model B 2');
  });

  it('keeps a model outside the list as the last checked row until another is chosen', async () => {
    const list: ModelOption[] = [{ id: 'x', name: 'Model X', outside: true }, ...models];
    const user = await openByKey({ models: list, value: 'x' });
    const rows = radios(main());
    expect(rows[rows.length - 1]).toBe(radio(/Model X/));
    expect(radio(/Model X/)).toHaveAccessibleDescription('Not in the current list');
    expect(checkedIn(main())).toEqual([radio(/Model X/)]);
    await user.keyboard('{Home}{Enter}');
    await waitFor(() => expect(menu()).not.toBeInTheDocument());
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('menuitemradio', { name: /Model X/ })).not.toBeInTheDocument();
  });

  it('while loading shows the current model checked and a row that cannot be focused', async () => {
    const user = await openByKey({ status: 'loading', value: 'old' });
    expect(radios(main())).toHaveLength(1);
    expect(radio(/Model A 1/)).toHaveFocus();
    expect(radio(/Model A 1/)).toHaveAttribute('aria-checked', 'true');
    expect(menu()).toHaveAccessibleDescription('Loading models…');
    expect(document.querySelector('.ds-menu__note .ds-spinner-root--12')).not.toBeNull();
    expect(screen.queryByRole('menuitem', { name: /More models/ })).not.toBeInTheDocument();
    await user.keyboard('{ArrowDown}');
    expect(row(/Effort/)).toHaveFocus();
  });

  it('when the list failed shows the line, a retry that keeps the menu open, and names only', async () => {
    const onRetry = vi.fn();
    function Failing() {
      const [status, setStatus] = useState<'failed' | 'loading'>('failed');
      return (
        <Harness
          status={status}
          onRetry={() => {
            onRetry();
            setStatus('loading');
          }}
        />
      );
    }
    const user = userEvent.setup();
    render(<Failing />);
    await user.click(trigger());
    expect(menu()).toHaveAccessibleDescription('The model list could not be read.');
    expect(radios(main())).toHaveLength(5);
    expect(document.querySelector('.ds-menu__desc')).toBeNull();
    expect(screen.queryByRole('menuitem', { name: /More models/ })).not.toBeInTheDocument();
    await user.keyboard('{Home}');
    expect(row(/Try again/)).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(menu()).toBeInTheDocument();
    // The retry row is gone: focus stays in the menu.
    expect(radio(/Model B 2/)).toHaveFocus();
  });

  it('shows each id once', async () => {
    await openByKey({ models: [...models, models[0]!] });
    expect(screen.getAllByRole('menuitemradio', { name: /Model A 2/ })).toHaveLength(1);
  });

  it('as a field shows the model only and has no Effort row', async () => {
    await openByKey({ variant: 'field' });
    expect(trigger()).toHaveClass('ds-input', 'ds-model-picker__trigger--field');
    expect(trigger()).toHaveAccessibleName('Model: Model B 2');
    expect(screen.queryByRole('menuitem', { name: /Effort/ })).not.toBeInTheDocument();
    expect(row(/More models/)).toBeInTheDocument();
  });
});

describe('ModelPicker accessibility and layers', () => {
  it.each([['ready'], ['loading'], ['failed']] as const)('has no detectable violations, %s', async (status) => {
    const { container } = render(<Harness status={status} defaultOpen />);
    await expectNoA11yViolations(container);
  });

  it('has no detectable violations with a submenu open', async () => {
    const user = await openByKey();
    await user.keyboard('{End}{ArrowRight}');
    await expectNoA11yViolations(document.querySelector('.ds-model-picker')!);
  });

  it('shows the menu and the submenu in the top layer, where the browser has it', async () => {
    const showPopover = vi.fn();
    HTMLElement.prototype.showPopover = showPopover;
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(trigger());
    // jsdom hides a `[popover]` it cannot open from role queries, so these read the elements.
    const menus = () => document.querySelectorAll('[role="menu"]');
    expect(menus()[0]).toHaveAttribute('popover', 'manual');
    fireEvent.click(document.querySelector('[data-item-id="more"]')!);
    expect(menus()[1]).toHaveAttribute('popover', 'manual');
    expect(showPopover).toHaveBeenCalledTimes(2);
    delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover;
  });

  it('inside a dialog, Escape closes the submenu, then the menu, then the dialog', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog open title="Settings" onClose={onClose}>
        <ModelPicker models={models} efforts={efforts} labels={labels} onModelChange={onModelChange} />
      </Dialog>,
    );
    trigger().focus();
    await user.keyboard('{Enter}{End}{ArrowRight}{Escape}');
    expect(row(/More models/)).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger()).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

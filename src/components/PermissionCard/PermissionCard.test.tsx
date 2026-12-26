import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { PermissionCard } from './PermissionCard';
import type { PermissionCardChoice, PermissionCardProps, PermissionCardSave } from './PermissionCard';

const parts = ['git add docs/guide.md ', '&& git commit -m "Update the guide" ', '&& git push origin main'];
const line = parts.join('');

const edit: NonNullable<PermissionCardSave['edit']> = {
  label: 'Edit',
  ariaLabel: 'Edit the command to allow',
  kindLabel: 'What to allow',
  startLabel: 'Commands that start with',
  exactLabel: 'One exact command',
  fieldLabel: 'Command',
  initial: { kind: 'start', start: 'git add', exact: line },
};
const save: PermissionCardSave = {
  sentence: 'Always allow commands that start with',
  code: 'git add',
  notes: [{ text: 'Wider than this request.' }, { text: 'Much wider.', tone: 'warning' }],
  scope: 'Applies to every chat.',
  confirmLabel: 'Save and allow',
  cancelLabel: 'Cancel',
  edit,
};
const base: PermissionCardProps = {
  title: 'Permission needed',
  summary: 'Run this command',
  code: { text: parts },
  save,
  onceOnly: 'You can only allow this once.',
  allowLabel: 'Allow',
  alwaysAllowLabel: 'Always allow',
  denyLabel: 'Deny',
  changeLabel: 'Change how this org asks for permission',
};

const button = (name: string) => screen.getByRole('button', { name });
const step = () => screen.getByRole('group', { name: /Always allow commands that start with/ });
const blocks = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('.ds-permission-code__block'));
const field = () => screen.getByRole('textbox', { name: 'Command' }) as HTMLInputElement;
const filled = (container: HTMLElement) => Array.from(container.querySelectorAll('.ds-button--primary')).map((b) => b.textContent);

async function openForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(button('Always allow'));
  await user.click(button('Edit the command to allow'));
}

/** As the app does: the error follows the text the form reports. */
function Checked(props: Partial<PermissionCardProps>) {
  const [choice, setChoice] = useState<PermissionCardChoice | null>(null);
  const error = choice?.text.includes('*') ? 'Remove the *.' : undefined;
  return <PermissionCard {...base} {...props} save={{ ...save, edit: { ...edit, error, onChange: setChoice } }} />;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PermissionCard step 1', () => {
  it('shows the request whole, one filled button and no field', () => {
    const { container } = render(<PermissionCard {...base} code={{ text: parts, label: 'What it sends' }} codeNotes={['It keeps running in the background.']} />);
    expect(screen.getByRole('heading', { name: 'Permission needed' })).toBeInTheDocument();
    expect(screen.getByText('What it sends')).toBeInTheDocument();
    expect(screen.getByText('It keeps running in the background.')).toBeInTheDocument();
    expect(blocks(container)[0]!.textContent).toBe(line);
    expect(filled(container)).toEqual(['Allow']);
    expect(button('Always allow')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(save.scope)).toBeNull();
  });

  it('draws each part on its own line without adding a character; a string is one text', () => {
    const { container, rerender } = render(<PermissionCard {...base} />);
    const lines = () => Array.from(container.querySelectorAll('.ds-permission-code__line')).map((l) => l.textContent);
    expect(lines()).toEqual(parts);
    rerender(<PermissionCard {...base} code={{ text: ['ls'] }} />);
    expect(lines()).toEqual(['ls']);
    rerender(<PermissionCard {...base} code={{ text: 'ls' }} />);
    expect(lines()).toEqual([]);
    expect(blocks(container)[0]!.textContent).toBe('ls');
  });

  it('copies the one line from a selection inside the block, and leaves other selections alone', () => {
    const { container } = render(<PermissionCard {...base} />);
    const block = blocks(container)[0]!;
    const select = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
    };
    const copy = () => {
      const setData = vi.fn();
      const event = createEvent.copy(block, { clipboardData: { setData } });
      fireEvent(block, event);
      return { setData, prevented: event.defaultPrevented };
    };
    select(block);
    const inside = copy();
    expect(inside.setData).toHaveBeenCalledWith('text/plain', line);
    expect(inside.prevented).toBe(true);
    select(container);
    const outside = copy();
    expect(outside.setData).not.toHaveBeenCalled();
    expect(outside.prevented).toBe(false);
  });

  it('keeps markup in any text as text', async () => {
    const attack = '<img src=x onerror=alert(1)>';
    const user = userEvent.setup();
    const { container } = render(
      <PermissionCard
        {...base}
        summary={attack}
        code={{ text: [attack], label: attack }}
        codeNotes={[attack]}
        save={{ ...save, sentence: attack, code: attack, notes: [{ text: attack }], scope: attack }}
      />,
    );
    await user.click(button('Always allow'));
    expect(container.querySelector('img')).toBeNull();
    expect(blocks(container).map((b) => b.textContent)).toEqual([attack, attack]);
  });

  it('says why it can only be allowed once, only when nothing can be saved', () => {
    const { rerender } = render(<PermissionCard {...base} />);
    expect(screen.queryByText('You can only allow this once.')).toBeNull();
    rerender(<PermissionCard {...base} save={undefined} />);
    const note = screen.getByText('You can only allow this once.');
    expect(screen.queryByRole('button', { name: 'Always allow' })).toBeNull();
    expect(button('Allow').compareDocumentPosition(note)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(note.compareDocumentPosition(button('Change how this org asks for permission'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('moves focus to Allow only when asked, and leaves out the link when absent', () => {
    const { rerender } = render(<PermissionCard {...base} />);
    expect(button('Allow')).not.toHaveFocus();
    rerender(<PermissionCard {...base} changeLabel={undefined} autoFocus />);
    expect(button('Allow')).toHaveFocus();
    expect(screen.queryByText('Change how this org asks for permission')).toBeNull();
  });

  it('collapses to a system line once resolved', () => {
    render(<PermissionCard {...base} resolvedLabel="Permission: ls" />);
    expect(screen.getByText('Permission: ls')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('the unreadable variant offers to ask in the chat', async () => {
    const onAsk = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} unreadable={{ message: 'Could not show it.', askLabel: 'Ask in the chat instead', onAsk }} />);
    await user.click(button('Ask in the chat instead'));
    expect(onAsk).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Allow' })).toBeNull();
    expect(screen.queryByText('You can only allow this once.')).toBeNull();
  });
});

describe('PermissionCard scrolling block', () => {
  const overflow = () => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(600);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(240);
  };

  it('is a focusable region named by the sentence, with the scroll line, only while it overflows', () => {
    const { container, rerender } = render(<PermissionCard {...base} scrollLabel="Scroll to read all." />);
    expect(screen.queryByRole('region')).toBeNull();
    expect(blocks(container)[0]).not.toHaveAttribute('tabindex');
    expect(screen.queryByText('Scroll to read all.')).toBeNull();
    overflow();
    rerender(<PermissionCard {...base} scrollLabel="Scroll to read all." code={{ text: 'a much longer text' }} />);
    expect(screen.getByRole('region', { name: 'Run this command' })).toHaveAttribute('tabindex', '0');
    expect(blocks(container)[0]!.scrollTop).toBe(0);
    expect(screen.getByText('Scroll to read all.')).toBeInTheDocument();
  });

  it('follows ResizeObserver, and the saved block has the same rules', async () => {
    const callbacks: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          callbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    const user = userEvent.setup();
    render(<PermissionCard {...base} scrollLabel="Scroll to read all." />);
    await user.click(button('Always allow'));
    expect(screen.queryByRole('region')).toBeNull();
    overflow();
    act(() => callbacks.forEach((callback) => callback()));
    expect(screen.getByRole('region', { name: 'Run this command' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('region', { name: 'Always allow commands that start with' })).toHaveAttribute('tabindex', '0');
    expect(screen.getAllByText('Scroll to read all.')).toHaveLength(2);
  });
});

describe('PermissionCard step 2', () => {
  it('Always allow saves nothing: it shows what would be saved, in place of the step 1 buttons', async () => {
    const onAlways = vi.fn();
    const onAllow = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<PermissionCard {...base} onAlwaysAllow={onAlways} onAllow={onAllow} />);
    await user.click(button('Always allow'));
    expect(onAlways).not.toHaveBeenCalled();
    expect(onAllow).not.toHaveBeenCalled();
    for (const name of ['Allow', 'Always allow', 'Deny', 'Change how this org asks for permission']) expect(screen.queryByRole('button', { name })).toBeNull();
    expect(step()).toHaveFocus();
    expect(step()).toHaveAccessibleName('Always allow commands that start with git add');
    expect(step()).toHaveAccessibleDescription(/Wider than this request\..*Much wider\..*Applies to every chat\./);
    expect(blocks(container)).toHaveLength(2);
    expect(within(step()).getByText('Much wider.').closest('li')).toHaveClass('is-warning');
    expect(within(step()).getByText('Much wider.').closest('li')!.querySelector('svg')).not.toBeNull();
    expect(within(step()).getByText('Wider than this request.').closest('li')!.querySelector('svg')).toBeNull();
    expect(filled(container)).toEqual(['Save and allow']);
  });

  it('Enter twice on Always allow saves nothing', async () => {
    const onAlways = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} onAlwaysAllow={onAlways} />);
    button('Always allow').focus();
    await user.keyboard('{Enter}{Enter}');
    expect(step()).toHaveFocus();
    expect(onAlways).not.toHaveBeenCalled();
  });

  it('scrolls just enough to show the buttons, without the focus scrolling first', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const user = userEvent.setup();
    render(<PermissionCard {...base} />);
    await user.click(button('Always allow'));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
    expect(scroll.mock.contexts[0]).toBe(button('Save and allow').parentElement);
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('Save and allow calls with no choice; not filled when the card is not last', async () => {
    const onAlways = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<PermissionCard {...base} onAlwaysAllow={onAlways} last={false} />);
    await user.click(button('Always allow'));
    expect(filled(container)).toEqual([]);
    await user.click(button('Save and allow'));
    expect(onAlways).toHaveBeenCalledTimes(1);
    expect(onAlways).toHaveBeenCalledWith(undefined);
  });

  it('does not call again while a promise is pending', async () => {
    let finish: () => void = () => {};
    const onAlways = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    render(<PermissionCard {...base} onAlwaysAllow={onAlways} />);
    await user.click(button('Always allow'));
    await user.click(button('Save and allow'));
    await user.click(button('Save and allow'));
    expect(onAlways).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    await user.click(button('Save and allow'));
    expect(onAlways).toHaveBeenCalledTimes(2);
  });

  it('Cancel and Esc go back to step 1 with focus on Always allow; Esc goes no further', async () => {
    const outer = vi.fn();
    const native = vi.fn();
    const user = userEvent.setup();
    render(
      <div onKeyDown={outer}>
        <PermissionCard {...base} />
      </div>,
    );
    document.addEventListener('keydown', native);
    await user.click(button('Always allow'));
    await user.click(button('Cancel'));
    expect(button('Always allow')).toHaveFocus();
    await user.click(button('Always allow'));
    outer.mockClear();
    native.mockClear();
    await user.keyboard('{Escape}');
    expect(button('Always allow')).toHaveFocus();
    expect(outer).not.toHaveBeenCalled();
    expect(native).not.toHaveBeenCalled();
    // In step 1 Esc is left alone.
    await user.keyboard('{Escape}');
    expect(outer).toHaveBeenCalledTimes(1);
    expect(native).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', native);
  });

  it('goes back to step 1 without losing focus when nothing can be saved any more', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PermissionCard {...base} />);
    await user.click(button('Always allow'));
    rerender(<PermissionCard {...base} save={undefined} />);
    expect(button('Allow')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Save and allow' })).toBeNull();
    rerender(<PermissionCard {...base} />);
    expect(button('Always allow')).toBeInTheDocument();
  });

  it('does not take focus from elsewhere when nothing can be saved any more', async () => {
    const user = userEvent.setup();
    const ui = (props: PermissionCardProps) => (
      <>
        <input aria-label="Other" />
        <PermissionCard {...props} />
      </>
    );
    const { rerender } = render(ui(base));
    await user.click(button('Always allow'));
    screen.getByRole('textbox', { name: 'Other' }).focus();
    rerender(ui({ ...base, save: undefined }));
    expect(screen.getByRole('textbox', { name: 'Other' })).toHaveFocus();
  });
});

describe('PermissionCard editing', () => {
  it('replaces the sentence with the radios and the field, focus at the end of the text', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} save={{ ...save, edit: { ...edit, onChange } }} />);
    await openForm(user);
    expect(screen.queryByText('Always allow commands that start with')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit the command to allow' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Edit the command to allow' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'What to allow' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Commands that start with' })).toBeChecked();
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue('git add');
    expect(field().selectionStart).toBe(7);
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'start', text: 'git add' });
  });

  it('each radio keeps its own text, and the choice is what is saved', async () => {
    const onChange = vi.fn();
    const onAlways = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} onAlwaysAllow={onAlways} save={{ ...save, edit: { ...edit, onChange } }} />);
    await openForm(user);
    await user.type(field(), ' docs');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'start', text: 'git add docs' });
    await user.click(screen.getByRole('radio', { name: 'One exact command' }));
    expect(field()).toHaveValue(line);
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'exact', text: line });
    await user.clear(field());
    await user.type(field(), 'git status');
    await user.click(screen.getByRole('radio', { name: 'Commands that start with' }));
    expect(field()).toHaveValue('git add docs');
    await user.click(screen.getByRole('radio', { name: 'One exact command' }));
    await user.click(button('Save and allow'));
    expect(onAlways).toHaveBeenCalledWith({ kind: 'exact', text: 'git status' });
  });

  it('Enter in the field does nothing', async () => {
    const onAlways = vi.fn();
    const submit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={submit}>
        <PermissionCard {...base} onAlwaysAllow={onAlways} />
      </form>,
    );
    await openForm(user);
    await user.keyboard('{Enter}');
    expect(onAlways).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    expect(field()).toHaveFocus();
  });

  it('Cancel and Esc drop the edit, report it closed, and start again from the proposal', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<PermissionCard {...base} save={{ ...save, edit: { ...edit, onChange } }} />);
    for (const leave of [() => user.click(button('Cancel')), () => user.keyboard('{Escape}')]) {
      await openForm(user);
      expect(field()).toHaveValue('git add');
      await user.type(field(), ' x');
      await leave();
      expect(onChange).toHaveBeenLastCalledWith(null);
      expect(button('Always allow')).toHaveFocus();
      expect(screen.queryByRole('textbox')).toBeNull();
    }
  });

  it('an invalid text shows the error, hides the notes, and cannot be saved', async () => {
    const onAlways = vi.fn();
    const user = userEvent.setup();
    render(<Checked onAlwaysAllow={onAlways} />);
    await openForm(user);
    expect(screen.getByText('Much wider.')).toBeInTheDocument();
    await user.type(field(), ' *');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveAccessibleDescription('Remove the *.');
    expect(screen.queryByText('Much wider.')).toBeNull();
    expect(screen.getByText(save.scope)).toBeInTheDocument();
    const confirm = button('Save and allow');
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    expect(confirm).not.toBeDisabled();
    confirm.focus();
    expect(confirm).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(field()).toHaveFocus();
    await user.click(confirm);
    expect(field()).toHaveFocus();
    expect(onAlways).not.toHaveBeenCalled();
  });

  it('a refused save moves focus to the field, answered at once or later', async () => {
    const user = userEvent.setup();
    for (const answer of [() => false, () => Promise.resolve(false)]) {
      const { unmount } = render(<PermissionCard {...base} onAlwaysAllow={answer} />);
      await openForm(user);
      await user.click(button('Save and allow'));
      expect(field()).toHaveFocus();
      unmount();
    }
  });

  it('announces notes and errors in one region, after a pause, each error once', async () => {
    vi.useFakeTimers();
    const view = (note: string, error?: string) => <PermissionCard {...base} save={{ ...save, notes: [{ text: note }], edit: { ...edit, error } }} />;
    const { container, rerender } = render(view('First note.'));
    const regions = () => container.querySelectorAll<HTMLElement>('[aria-live]');
    const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    fireEvent.click(button('Always allow'));
    expect(regions()).toHaveLength(0);
    fireEvent.click(button('Edit the command to allow'));
    // The only live region, the field's own error included.
    expect(regions()).toHaveLength(1);
    const region = regions()[0]!;
    expect(region).toHaveAttribute('aria-live', 'polite');
    const said: string[] = [];
    const observer = new MutationObserver(() => said.push(region.textContent ?? ''));
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    await wait(600);
    expect(region.textContent).toBe('');

    fireEvent.change(field(), { target: { value: 'gh *' } });
    rerender(view('First note.', 'Remove the *.'));
    await wait(400);
    fireEvent.change(field(), { target: { value: 'gh **' } });
    await wait(400);
    expect(region.textContent).toBe('');
    await wait(100);
    expect(region.textContent).toBe('Remove the *.');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(regions()).toHaveLength(1);

    fireEvent.change(field(), { target: { value: 'gh ***' } });
    await wait(600);
    expect(said.filter((text) => text === 'Remove the *.')).toHaveLength(1);
    rerender(view('Second note.'));
    await wait(499);
    expect(region.textContent).toBe('Remove the *.');
    await wait(1);
    expect(region.textContent).toBe('Second note.');
    observer.disconnect();
  });
});

describe('PermissionCard accessibility', () => {
  it('has no detectable violations in either step, the form, and the error', async () => {
    const user = userEvent.setup();
    const { container } = render(<Checked />);
    await expectNoA11yViolations(container);
    await user.click(button('Always allow'));
    await expectNoA11yViolations(container);
    await user.click(button('Edit the command to allow'));
    await expectNoA11yViolations(container);
    await user.type(field(), '*');
    await expectNoA11yViolations(container);
  });

  it('has none with a scrolling block and nothing to save', async () => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(600);
    const { container } = render(<PermissionCard {...base} save={undefined} scrollLabel="Scroll." />);
    expect(screen.getByRole('region')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

describe('PermissionCard leaving', () => {
  it('fades out, is inert and hidden from assistive technology', () => {
    const { container } = render(<PermissionCard {...base} leaving />);
    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveClass('is-leaving');
    expect(card).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('PermissionCard exit with onLeft', () => {
  it('fades, folds, then calls onLeft after fast plus fold', () => {
    vi.useFakeTimers();
    const onLeft = vi.fn();
    const { container, rerender } = render(<PermissionCard {...base} onLeft={onLeft} />);
    expect(container.querySelector('.ds-permission-slot')).toBeInTheDocument();
    rerender(<PermissionCard {...base} onLeft={onLeft} leaving />);
    const slot = container.querySelector('.ds-permission-slot') as HTMLElement;
    expect(slot).not.toHaveClass('is-folding');
    expect(container.querySelector('.ds-permission-card')).toHaveClass('is-leaving');
    act(() => void vi.advanceTimersByTime(140));
    expect(slot).toHaveClass('is-folding', 'is-removing');
    expect(onLeft).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(260));
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('folds to the resolved line, which mounts at the start of the fold', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<PermissionCard {...base} onLeft={() => {}} />);
    rerender(<PermissionCard {...base} onLeft={() => {}} leaving resolvedLabel="Permission: x" />);
    expect(screen.queryByText('Permission: x')).not.toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(140));
    expect(screen.getByText('Permission: x')).toBeInTheDocument();
    expect(container.querySelector('.ds-permission-slot')).toHaveClass('is-resolving');
  });

  it('takes one frame under reduced motion', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })));
    const onLeft = vi.fn();
    const { rerender } = render(<PermissionCard {...base} onLeft={onLeft} />);
    rerender(<PermissionCard {...base} onLeft={onLeft} leaving />);
    act(() => void vi.advanceTimersByTime(20));
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('keeps the plain fade when onLeft is not passed', () => {
    const { container } = render(<PermissionCard {...base} leaving />);
    expect(container.querySelector('.ds-permission-slot')).not.toBeInTheDocument();
  });

  it('moves focus to the next pending card Allow before the card goes inert', () => {
    const ui = (leaving: boolean) => (
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} title="First" onLeft={() => {}} leaving={leaving} />
        <PermissionCard {...base} title="Second" onLeft={() => {}} />
      </div>
    );
    const { rerender } = render(ui(false));
    const first = screen.getByRole('heading', { name: 'First' }).closest('.ds-permission-card') as HTMLElement;
    (first.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(ui(true));
    const second = screen.getByRole('heading', { name: 'Second' }).closest('.ds-permission-card') as HTMLElement;
    expect(document.activeElement).toBe(second.querySelector('[data-permission-allow]'));
  });

  it('moves focus to the step 2 of the next card when it has no Allow', async () => {
    const user = userEvent.setup();
    const ui = (leaving: boolean) => (
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} title="First" onLeft={() => {}} leaving={leaving} />
        <PermissionCard {...base} title="Second" onLeft={() => {}} />
      </div>
    );
    const { rerender } = render(ui(false));
    const card = (name: string) => screen.getByRole('heading', { name }).closest('.ds-permission-card') as HTMLElement;
    await user.click(within(card('Second')).getByRole('button', { name: 'Always allow' }));
    within(card('First')).getByRole('button', { name: 'Allow' }).focus();
    rerender(ui(true));
    expect(document.activeElement).toBe(card('Second').querySelector('[data-permission-step]'));
  });

  it('a card leaving from step 2 moves focus on and hands over as usual', async () => {
    const user = userEvent.setup();
    const onLeft = vi.fn();
    const ui = (leaving: boolean) => (
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={onLeft} leaving={leaving} />
      </div>
    );
    const { rerender } = render(ui(false));
    await user.click(button('Always allow'));
    button('Save and allow').focus();
    rerender(ui(true));
    expect(document.activeElement).toBe(screen.getByRole('log'));
    await vi.waitFor(() => expect(onLeft).toHaveBeenCalledTimes(1));
  });

  it('moves focus to returnFocusRef, else to the log', () => {
    const target = document.createElement('button');
    document.body.appendChild(target);
    const ref = { current: target };
    const ui = (leaving: boolean) => (
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} returnFocusRef={ref} leaving={leaving} />
      </div>
    );
    const { rerender } = render(ui(false));
    (document.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(ui(true));
    expect(document.activeElement).toBe(target);
    target.remove();
  });

  it('moves focus to the log when nothing else is given', () => {
    const ui = (leaving: boolean) => (
      <div role="log" aria-label="Thread">
        <PermissionCard {...base} onLeft={() => {}} leaving={leaving} />
      </div>
    );
    const { rerender } = render(ui(false));
    (document.querySelector('[data-permission-allow]') as HTMLElement).focus();
    rerender(ui(true));
    expect(document.activeElement).toBe(screen.getByRole('log'));
  });
});

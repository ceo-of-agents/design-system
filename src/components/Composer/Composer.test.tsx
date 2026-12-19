import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { Composer, ComposerDropZone } from './Composer';
import type { ComposerProps } from './Composer';

function Host(props: Partial<ComposerProps> & { onSend?: (text: string) => void }) {
  const [value, setValue] = useState(props.value ?? '');
  return (
    <Composer
      textareaLabel="Message Sam"
      placeholder="Message Sam"
      attachLabel="Attach files"
      sendLabel="Send"
      hint="Enter to send, Shift+Enter for a new line"
      commandHint="Runs as you after you confirm."
      onSend={() => undefined}
      {...props}
      value={value}
      onChange={setValue}
    />
  );
}

describe('Composer', () => {
  it('draws a notice above the shell, inside the wrap', () => {
    const { container } = render(<Host notice={<div>Two notes waiting</div>} />);
    const wrap = container.querySelector('.ds-composer-wrap');
    const notice = container.querySelector('.ds-composer__notice');
    expect(notice).toHaveTextContent('Two notes waiting');
    expect(wrap?.firstElementChild).toBe(notice);
    expect(notice?.nextElementSibling).toHaveClass('ds-composer');
  });

  it('names the text area, describes it with the hint and keeps Send disabled while empty', () => {
    render(<Host />);
    const box = screen.getByRole('textbox', { name: 'Message Sam' });
    expect(box).toHaveAccessibleDescription('Enter to send, Shift+Enter for a new line');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('Enter sends, Shift+Enter adds a line, Enter during IME composition does not send', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<Host onSend={onSend} />);
    const box = screen.getByRole('textbox');
    await user.type(box, 'hello');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(onSend).not.toHaveBeenCalled();
    expect(box).toHaveValue('hello\n');
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledWith('hello\n');
  });

  it('Send is ready with an attachment and no text, and stays disabled while a requirement is unmet', () => {
    const { rerender } = render(<Host hasAttachments />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
    rerender(<Host hasAttachments sendBlocked />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('swaps the hint for the command hint while the text starts with "!"', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.type(screen.getByRole('textbox'), '!ls');
    expect(screen.getByText('Runs as you after you confirm.')).toBeInTheDocument();
  });

  it('Esc clears the reply chip but not the resume chip', async () => {
    const onReply = vi.fn();
    const onResume = vi.fn();
    const user = userEvent.setup();
    render(
      <Host
        chips={[
          { id: 'a', kind: 'resume', label: 'Resuming:', text: 'Launch plan', removeLabel: 'Stop resuming this chapter', onRemove: onResume },
          { id: 'b', kind: 'reply', label: 'Replying to:', text: 'Approve budget', removeLabel: 'Stop replying to this item', onRemove: onReply },
        ]}
      />,
    );
    await user.click(screen.getByRole('textbox'));
    await user.keyboard('{Escape}');
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onResume).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('a quote chip is a button that jumps and has its own remove button', async () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<Host chips={[{ id: 'q', kind: 'quote', text: 'First line', openLabel: 'Go to the quoted message: First line', onOpen, removeLabel: 'Remove the quote', onRemove }]} />);
    await user.click(screen.getByRole('button', { name: 'Go to the quoted message: First line' }));
    await user.click(screen.getByRole('button', { name: 'Remove the quote' }));
    expect(onOpen).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });

  it('disables the controls while the chat hands over', () => {
    render(<Host disabled placeholder="Waiting for the handoff…" />);
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Attach files' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('shows the error line as an alert', () => {
    render(<Host error="Could not send. Try again." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not send. Try again.');
  });

  it('pasting an image attaches it, plain text pastes as usual', () => {
    const onPasteFiles = vi.fn();
    render(<Host onPasteFiles={onPasteFiles} />);
    const box = screen.getByRole('textbox');
    const file = new File(['x'], 'shot.png', { type: 'image/png' });
    const withFile = createEvent.paste(box, { clipboardData: { files: [file], getData: () => '' } });
    fireEvent(box, withFile);
    expect(onPasteFiles).toHaveBeenCalledWith([file]);
    const plain = createEvent.paste(box, { clipboardData: { files: [], getData: () => 'text' } });
    fireEvent(box, plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(onPasteFiles).toHaveBeenCalledTimes(1);
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Host error="Could not send." note="Applies from your next message" />);
    await expectNoA11yViolations(container);
  });
});

describe('ComposerDropZone', () => {
  const files = { types: ['Files'], files: [new File(['x'], 'a.txt')], dropEffect: 'none' };
  it('takes the focus look only while files are over a writable chat, and drops the files', () => {
    const onDropFiles = vi.fn();
    const { container } = render(
      <ComposerDropZone onDropFiles={onDropFiles}>
        <Host />
      </ComposerDropZone>,
    );
    const zone = container.querySelector('.ds-composer-dropzone') as HTMLElement;
    const shell = container.querySelector('.ds-composer') as HTMLElement;
    fireEvent.dragOver(zone, { dataTransfer: files });
    expect(shell).toHaveClass('is-dragover');
    const toChild = createEvent.dragLeave(zone);
    Object.defineProperty(toChild, 'relatedTarget', { value: shell });
    fireEvent(zone, toChild);
    expect(shell).toHaveClass('is-dragover');
    fireEvent.dragLeave(zone);
    expect(shell).not.toHaveClass('is-dragover');
    fireEvent.dragOver(zone, { dataTransfer: files });
    fireEvent.drop(zone, { dataTransfer: files });
    expect(onDropFiles).toHaveBeenCalledWith(files.files);
    expect(shell).not.toHaveClass('is-dragover');
  });

  it('ignores a drag that is not files and a drop on a chat that cannot write', () => {
    const onDropFiles = vi.fn();
    const { container } = render(
      <ComposerDropZone canWrite={false} onDropFiles={onDropFiles}>
        <Host disabled />
      </ComposerDropZone>,
    );
    const zone = container.querySelector('.ds-composer-dropzone') as HTMLElement;
    const shell = container.querySelector('.ds-composer') as HTMLElement;
    fireEvent.dragOver(zone, { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(shell).not.toHaveClass('is-dragover');
    const dt = { ...files };
    fireEvent.dragOver(zone, { dataTransfer: dt });
    expect(dt.dropEffect).toBe('none');
    fireEvent.drop(zone, { dataTransfer: dt });
    expect(onDropFiles).not.toHaveBeenCalled();
    expect(shell).not.toHaveClass('is-dragover');
  });
});

describe('Composer alignment', () => {
  // jsdom does not lay out, so the test pins the rule that keeps the buttons centred on the last line.
  const css = readFileSync(join(__dirname, 'Composer.css'), 'utf8');

  it('keeps the 44 px box and centres the buttons on the last line', () => {
    expect(css).toMatch(/\.ds-composer__row\s*\{[^}]*align-items:\s*flex-end/);
    expect(css).toMatch(/--_pad:\s*calc\(\(var\(--size-composer-min\) - 1lh\) \/ 2\)/);
    expect(css).toMatch(/min-height:\s*var\(--size-composer-min\)/);
    expect(css).toMatch(/max-height:\s*calc\(8lh \+ 2 \* var\(--_pad\)\)/);
    expect(css).toMatch(/margin-block-end:\s*calc\(\(var\(--size-composer-min\) - var\(--size-control-md\)\) \/ 2\)/);
    expect(css).toMatch(/padding-block:\s*var\(--_pad\)/);
  });

  it('keeps the input and both buttons in the same row', () => {
    const { container } = render(<Host />);
    const row = container.querySelector('.ds-composer__row');
    expect(row?.querySelectorAll('button')).toHaveLength(2);
    expect(row?.querySelector('textarea.ds-composer__input')).not.toBeNull();
  });

  it('never truncates the hint with an ellipsis and hides it whole when it does not fit', () => {
    const css = readFileSync(join(__dirname, 'Composer.css'), 'utf8');
    const rule = css.split('\n').find((l) => l.startsWith('.ds-composer__hint {')) ?? '';
    expect(rule).not.toContain('text-overflow');
    const hidden = css.split('\n').find((l) => l.startsWith('.ds-composer__hint.is-hidden')) ?? '';
    expect(hidden).toContain('visibility: hidden');

    const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300);
    const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120);
    try {
      render(<Host />);
      const hint = screen.getByText('Enter to send, Shift+Enter for a new line');
      expect(hint).toHaveClass('is-hidden');
      expect(screen.getByRole('textbox', { name: 'Message Sam' })).toHaveAccessibleDescription('Enter to send, Shift+Enter for a new line');
    } finally {
      sw.mockRestore();
      cw.mockRestore();
    }
  });

  it('shows the hint when it fits', () => {
    render(<Host />);
    expect(screen.getByText('Enter to send, Shift+Enter for a new line')).not.toHaveClass('is-hidden');
  });
});

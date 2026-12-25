import { useRef, useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AttachmentList, FileAttachment, ImageAttachment, ReplyChip, fileKindIcon } from './Attachment';
import { Icon } from '../Icon/Icon';
import { expectNoA11yViolations } from '../_internal/axe';

const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

describe('FileAttachment', () => {
  it('is a group named by the file, with a remove button named by the prop', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <AttachmentList label="Attachments">
        <FileAttachment name="quarterly-report-final.pdf" removeLabel="Remove quarterly-report-final.pdf" onRemove={onRemove} />
      </AttachmentList>,
    );
    expect(screen.getByRole('group', { name: 'quarterly-report-final.pdf' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove quarterly-report-final.pdf' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('truncates in the middle: the tail stays, the full name is read once', () => {
    const { container } = render(<FileAttachment name="quarterly-report-final.pdf" />);
    const head = container.querySelector('.ds-attachment__head')!;
    const tail = container.querySelector('.ds-attachment__tail')!;
    expect(head.textContent! + tail.textContent!).toBe('quarterly-report-final.pdf');
    expect(tail.textContent).toMatch(/\.pdf$/);
    expect(head).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('quarterly-report-final.pdf')).toHaveClass('ds-visually-hidden');
  });

  it('removes with Backspace and Delete while focused', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<FileAttachment name="notes.txt" removeLabel="Remove notes.txt" onRemove={onRemove} />);
    await user.tab();
    expect(screen.getByRole('group', { name: 'notes.txt' })).toHaveFocus();
    await user.keyboard('{Backspace}{Delete}');
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it('uploading: a named spinner replaces the icon and the chip is busy', () => {
    const { container } = render(<FileAttachment name="notes.txt" status="uploading" uploadingLabel="Uploading notes.txt" />);
    expect(screen.getByRole('img', { name: 'Uploading notes.txt' })).toBeInTheDocument();
    expect(container.querySelector('svg.ds-icon')).toBeNull();
    expect(screen.getByRole('group', { name: 'notes.txt' })).toHaveAttribute('aria-busy', 'true');
  });

  it('error: a danger chip with the text from props and a way to dismiss it', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<FileAttachment name="notes.txt" status="error" errorLabel="Could not attach notes.txt" removeLabel="Remove notes.txt" onRemove={onRemove} />);
    expect(screen.getByText('Could not attach notes.txt').closest('.ds-chip')).toHaveClass('ds-chip--danger');
    await user.click(screen.getByRole('button', { name: 'Remove notes.txt' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it.each(['file', 'image'])('error without onRemove (a sent message): no button (%s)', (kind) => {
    const props = { name: 'chart.png', status: 'error' as const, errorLabel: 'Image not available', removeLabel: 'Dismiss' };
    render(<AttachmentList label="Images">{kind === 'file' ? <FileAttachment {...props} /> : <ImageAttachment {...props} src={pixel} />}</AttachmentList>);
    expect(screen.getByRole('alert')).toHaveTextContent('Image not available');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('focus after a removal skips an error chip that has no button', async () => {
    const user = userEvent.setup();
    render(
      <AttachmentList label="Attachments">
        <FileAttachment name="a.txt" removeLabel="Remove a.txt" onRemove={() => {}} />
        <FileAttachment name="gone.png" status="error" errorLabel="Image not available" />
        <FileAttachment name="b.txt" removeLabel="Remove b.txt" onRemove={() => {}} />
      </AttachmentList>,
    );
    await user.click(screen.getByRole('button', { name: 'Remove a.txt' }));
    expect(screen.getByRole('group', { name: 'b.txt' })).toHaveFocus();
  });

  it('openable: the whole chip is one button, with no remove button', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<FileAttachment name="budget.xlsx" onOpen={onOpen} />);
    const button = screen.getByRole('button', { name: 'budget.xlsx' });
    expect(button).toHaveClass('ds-chip', 'ds-attachment--open');
    await user.click(button);
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('ImageAttachment', () => {
  it('composer: an image with the file name as alt and a corner remove button of at least 24 px', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<ImageAttachment name="chart.png" src={pixel} removeLabel="Remove chart.png" onRemove={onRemove} />);
    expect(screen.getByRole('img', { name: 'chart.png' })).toHaveClass('ds-image-attachment__img');
    const remove = screen.getByRole('button', { name: 'Remove chart.png' });
    expect(remove).toHaveClass('ds-icon-button--overlay', 'ds-icon-button--xs');
    await user.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('uploading: a named spinner over the thumbnail', () => {
    render(<ImageAttachment name="chart.png" src={pixel} status="uploading" uploadingLabel="Uploading chart.png" />);
    expect(screen.getByRole('img', { name: 'Uploading chart.png' })).toBeInTheDocument();
  });

  it('message: a tile that opens the image', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<ImageAttachment name="chart.png" src={pixel} placement="message" onOpen={onOpen} />);
    await user.click(screen.getByRole('button', { name: 'chart.png' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('ReplyChip', () => {
  it('shows the quoted text, is named, and removes', async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(<ReplyChip label="Replying to" text="Can you check the numbers before Friday?" removeLabel="Remove reply" onRemove={onRemove} />);
    const chip = screen.getByRole('group', { name: 'Replying to' });
    expect(within(chip).getByText('Can you check the numbers before Friday?')).toHaveClass('ds-reply-chip__text');
    await user.click(screen.getByRole('button', { name: 'Remove reply' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

function Composer({ initial = ['a.pdf', 'b.png', 'c.csv'] }: { initial?: string[] }) {
  const [files, setFiles] = useState(initial);
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <div>
      <AttachmentList label="Attachments" fallbackFocus={() => field.current}>
        {files.map((name) =>
          name.endsWith('.png') ? (
            <ImageAttachment
              key={name}
              name={name}
              src={pixel}
              removeLabel={`Remove ${name}`}
              onRemove={() => setFiles((all) => all.filter((x) => x !== name))}
            />
          ) : (
            <FileAttachment key={name} name={name} removeLabel={`Remove ${name}`} onRemove={() => setFiles((all) => all.filter((x) => x !== name))} />
          ),
        )}
      </AttachmentList>
      <textarea ref={field} aria-label="Message" />
    </div>
  );
}

describe('AttachmentList focus after removal', () => {
  it('moves focus to the next attachment, then to the fallback when none is left', async () => {
    const user = userEvent.setup();
    render(<Composer />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    // Remove the first: focus goes to the next one (an image: its remove button).
    await user.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(screen.queryByRole('group', { name: 'a.pdf' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove b.png' })).toHaveFocus();
    // Remove it with the keyboard: focus goes to the file chip after it.
    await user.keyboard('{Enter}');
    expect(screen.getByRole('group', { name: 'c.csv' })).toHaveFocus();
    // Remove the last one: focus goes to the message field.
    await user.keyboard('{Backspace}');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus();
  });

  it('removing from the middle with a Delete key keeps focus inside the list', async () => {
    const user = userEvent.setup();
    render(<Composer initial={['a.pdf', 'c.csv', 'd.csv']} />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('group', { name: 'c.csv' })).toHaveFocus();
    await user.keyboard('{Delete}');
    expect(screen.getByRole('group', { name: 'd.csv' })).toHaveFocus();
  });
});

describe('Attachments, accessibility', () => {
  it('has no detectable accessibility violations in any state', async () => {
    const { container } = render(
      <div>
        <AttachmentList label="Attachments">
          <ReplyChip label="Replying to" text="Can you check the numbers?" removeLabel="Remove reply" onRemove={() => {}} />
          <FileAttachment name="report.pdf" removeLabel="Remove report.pdf" onRemove={() => {}} />
          <FileAttachment name="notes.txt" status="uploading" uploadingLabel="Uploading notes.txt" />
          <FileAttachment name="bad.zip" status="error" errorLabel="Could not attach bad.zip" removeLabel="Remove bad.zip" onRemove={() => {}} />
          <ImageAttachment name="chart.png" src={pixel} removeLabel="Remove chart.png" onRemove={() => {}} />
        </AttachmentList>
        <AttachmentList label="Files in the message">
          <FileAttachment name="budget.xlsx" onOpen={() => {}} />
        </AttachmentList>
        <AttachmentList label="Images in the message" layout="grid">
          <ImageAttachment name="one.png" src={pixel} placement="message" onOpen={() => {}} />
          <ImageAttachment name="two.png" src={pixel} placement="message" onOpen={() => {}} />
        </AttachmentList>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe('ImageAttachment open hook', () => {
  it('has no open button when onOpen is not set', () => {
    render(
      <AttachmentList label="Attachments">
        <ImageAttachment name="chart.png" src={pixel} removeLabel="Remove chart.png" onRemove={() => {}} />
      </AttachmentList>,
    );
    expect(document.querySelector('.ds-image-attachment__open')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('opens the composer thumbnail on click, Enter and Space', async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(
      <AttachmentList label="Attachments">
        <ImageAttachment name="chart.png" src={pixel} openLabel="Open chart.png" onOpen={onOpen} removeLabel="Remove chart.png" onRemove={() => {}} />
      </AttachmentList>,
    );
    const open = screen.getByRole('button', { name: 'Open chart.png' });
    await user.click(open);
    expect(onOpen).toHaveBeenCalledTimes(1);
    open.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onOpen).toHaveBeenCalledTimes(3);
  });

  it('removing does not open', async () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <AttachmentList label="Attachments">
        <ImageAttachment name="chart.png" src={pixel} openLabel="Open chart.png" onOpen={onOpen} removeLabel="Remove chart.png" onRemove={onRemove} />
      </AttachmentList>,
    );
    await user.click(screen.getByRole('button', { name: 'Remove chart.png' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Open chart.png' }).contains(screen.getByRole('button', { name: 'Remove chart.png' }))).toBe(false);
  });

  it('AttachmentList forwards onOpenAttachment with the name and position', async () => {
    const onOpenAttachment = vi.fn();
    const user = userEvent.setup();
    render(
      <AttachmentList label="Attachments" onOpenAttachment={onOpenAttachment}>
        <ImageAttachment name="a.png" src={pixel} openLabel="Open a.png" />
        <ImageAttachment name="b.png" src={pixel} openLabel="Open b.png" />
      </AttachmentList>,
    );
    await user.click(screen.getByRole('button', { name: 'Open b.png' }));
    expect(onOpenAttachment).toHaveBeenCalledWith('b.png', 1);
  });
});

describe('FileAttachment size', () => {
  it('shows the size text after the name', () => {
    render(
      <AttachmentList label="Attachments">
        <FileAttachment name="report.pdf" size="2.4 MB" />
      </AttachmentList>,
    );
    expect(screen.getByText('2.4 MB')).toBeInTheDocument();
  });
});

describe('Attachment exit (leaving)', () => {
  it('stays mounted and inert while it leaves, then calls onLeft', () => {
    vi.useFakeTimers();
    try {
      const onLeft = vi.fn();
      render(
        <AttachmentList label="Attachments">
          <FileAttachment name="notes.txt" removeLabel="Remove notes.txt" onRemove={() => {}} leaving onLeft={onLeft} />
        </AttachmentList>,
      );
      const item = screen.getByRole('listitem');
      expect(item).toHaveClass('is-leaving');
      expect(item).toHaveAttribute('inert');
      expect(onLeft).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1000);
      expect(onLeft).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is an ordinary item while not leaving', () => {
    render(
      <AttachmentList label="Attachments">
        <FileAttachment name="notes.txt" />
        <ImageAttachment name="a.png" src={pixel} />
      </AttachmentList>,
    );
    for (const item of screen.getAllByRole('listitem')) {
      expect(item).not.toHaveClass('is-leaving');
      expect(item).not.toHaveAttribute('inert');
    }
  });
});

describe('file kind icons', () => {
  it('maps a MIME type to an icon', () => {
    expect(fileKindIcon('video/mp4')).toBe('video');
    expect(fileKindIcon('audio/mpeg')).toBe('audio');
    expect(fileKindIcon('application/pdf')).toBe('file-text');
    expect(fileKindIcon('image/png')).toBe('image');
    expect(fileKindIcon('text/plain')).toBe('attach');
    expect(fileKindIcon()).toBe('attach');
  });

  it('draws the kind icon, and the icon prop wins', () => {
    const drawn = (c: HTMLElement) => c.querySelector('svg.ds-icon')?.innerHTML;
    const { container, rerender } = render(<FileAttachment name="a.pdf" mimeType="application/pdf" />);
    expect(drawn(container)).toBe(drawn(render(<Icon name="file-text" />).container));
    rerender(<FileAttachment name="a.pdf" mimeType="application/pdf" icon="copy" />);
    expect(drawn(container)).toBe(drawn(render(<Icon name="copy" />).container));
    rerender(<FileAttachment name="a.bin" />);
    expect(drawn(container)).toBe(drawn(render(<Icon name="attach" />).container));
  });
});

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TruncationTooltip, splitFileName } from './truncation';

describe('splitFileName', () => {
  it('keeps the extension and a few letters before it', () => {
    expect(splitFileName('quarterly-report-final.pdf')).toEqual({ start: 'quarterly-report-fi', end: 'nal.pdf' });
  });
  it('leaves a short name whole', () => {
    expect(splitFileName('a.png')).toEqual({ start: 'a.png', end: '' });
  });
  it('keeps the last letters of a name without an extension', () => {
    expect(splitFileName('notes-from-the-meeting')).toEqual({ start: 'notes-from-the-m', end: 'eeting' });
  });
});

describe('TruncationTooltip', () => {
  const sizes = (scroll: number, client: number) => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
  };
  afterEach(() => vi.restoreAllMocks());

  it('shows the full text on hover only while truncated', async () => {
    sizes(200, 100);
    const user = userEvent.setup();
    render(
      <TruncationTooltip content="Full name">
        <span>Fu…</span>
      </TruncationTooltip>,
    );
    await user.hover(screen.getByText('Fu…'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
    expect(screen.getByRole('tooltip')).toHaveTextContent('Full name');
  });

  it('adds nothing when the text fits', () => {
    sizes(100, 100);
    render(
      <TruncationTooltip content="Full name">
        <span>Full name</span>
      </TruncationTooltip>,
    );
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

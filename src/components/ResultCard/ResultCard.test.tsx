import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expectNoA11yViolations } from '../_internal/axe';
import { ResultCard } from './ResultCard';
import type { ResultCardProps, ResultCardStatus } from './ResultCard';

const props = (over: Partial<ResultCardProps> = {}): ResultCardProps => ({
  title: 'Launch plan',
  meta: 'Document, by Sam',
  excerpt: 'The launch goes in three steps.',
  openLabel: 'Open Launch plan beside the chat',
  onOpen: () => undefined,
  moreLabel: 'More actions for Launch plan',
  menuItems: [{ id: 'reveal', label: 'Show in folder' }],
  ...over,
});
const open = () => screen.getByRole('button', { name: 'Open Launch plan beside the chat' });

describe('ResultCard', () => {
  it('is one title button and a sibling menu button, never nested', async () => {
    const onOpen = vi.fn();
    const openRef = createRef<HTMLButtonElement>();
    const user = userEvent.setup();
    render(<ResultCard {...props({ onOpen, openRef })} />);
    expect(openRef.current).toBe(open());
    expect(open()).toHaveAccessibleDescription('Document, by Sam The launch goes in three steps.');
    await user.tab();
    expect(open()).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onOpen).toHaveBeenCalledTimes(2);
    await user.tab();
    const more = screen.getByRole('button', { name: 'More actions for Launch plan' });
    expect(more).toHaveFocus();
    expect(open()).not.toContainElement(more);
    await user.click(more);
    expect(screen.getByRole('menuitem', { name: 'Show in folder' })).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('marks the one open beside the chat as current, and the note takes the line of the excerpt', () => {
    render(<ResultCard {...props({ status: 'open', note: 'Now beside the chat' })} />);
    expect(open()).toHaveAttribute('aria-current', 'true');
    expect(open()).toHaveAccessibleDescription('Document, by Sam Now beside the chat');
    expect(screen.queryByText('The launch goes in three steps.')).not.toBeInTheDocument();
  });

  it('outside the folders, or with no action, it is not a button', () => {
    const { rerender } = render(<ResultCard {...props({ status: 'outside', note: 'Outside.', menuItems: undefined })} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Launch plan')).toBeInTheDocument();
    rerender(<ResultCard {...props({ onOpen: undefined, menuItems: [] })} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the picture as a silent thumbnail, else the type icon', () => {
    const { container, rerender } = render(<ResultCard {...props({ thumbnail: 'data:image/png;base64,AA==' })} />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    rerender(<ResultCard {...props()} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.ds-result-card__thumb svg')).toBeInTheDocument();
  });

  it.each<ResultCardStatus>(['default', 'open', 'changing', 'changed', 'not-found', 'too-large', 'external', 'outside'])(
    'passes axe: %s',
    async (status) => {
      const { container } = render(<ResultCard {...props({ status, note: status === 'default' ? undefined : 'State' })} />);
      await expectNoA11yViolations(container);
    },
  );
});

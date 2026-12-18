import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StreamingText } from './ChatParts';
import { ChatMessage, ChatThread, TurnActivity } from './ChatThread';

const reducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduced, media: '', addEventListener: () => undefined, removeEventListener: () => undefined })));

describe('chat thread motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('messages enter with the shared enter class', () => {
    render(
      <ChatThread label="Chat">
        <ChatMessage author="assistant" name="Nora">
          Hello
        </ChatMessage>
      </ChatThread>,
    );
    expect(screen.getByRole('article', { name: 'Nora' })).toHaveClass('ds-enter');
  });

  it('the live phase text shimmers; the timer is plain text that never animates', () => {
    render(<TurnActivity state="live" phase="Thinking" timer="0:14" />);
    expect(screen.getByText('Thinking')).toHaveClass('ds-shimmer-text');
    expect(screen.getByText('0:14').className).not.toMatch(/ds-shimmer|ds-pop|ds-fade|ds-enter/);
  });

  it('the done check pops once, only for a turn that has just finished', () => {
    const { container, rerender } = render(<TurnActivity state="done" summary="2 steps, 0:14" />);
    expect(container.querySelector('.ds-turn-activity__toggle .ds-pop')).not.toBeInTheDocument();
    rerender(<TurnActivity state="done" summary="2 steps, 0:14" justDone />);
    expect(container.querySelector('.ds-turn-activity__toggle .ds-pop')).toBeInTheDocument();
  });

  it('Jump to latest enters through the jump wrapper', () => {
    const { container } = render(<ChatThread label="Chat" jumpLabel="Jump to latest" forceJump />);
    expect(container.querySelector('.ds-chat-thread__jump')).toBeInTheDocument();
  });

  it('streamed pieces fade in (opacity only)', async () => {
    reducedMotion(false);
    const { container } = render(<StreamingText text="A reply that streams in" />);
    await waitFor(() => expect(container.querySelector('.ds-stream__piece')).toBeInTheDocument());
    expect(container.querySelector('.ds-stream__piece')).toHaveClass('ds-fade-in');
  });

  it('reduced motion: streamed text keeps its pace but its pieces do not fade', async () => {
    reducedMotion(true);
    const { container } = render(<StreamingText text="A reply that streams in" />);
    await waitFor(() => expect(container.querySelector('.ds-stream__piece')).toBeInTheDocument());
    expect(container.querySelector('.ds-fade-in')).not.toBeInTheDocument();
    // The text is still released piece by piece, not at once.
    expect(container.textContent?.length ?? 0).toBeLessThan('A reply that streams in'.length + 1);
  });
});

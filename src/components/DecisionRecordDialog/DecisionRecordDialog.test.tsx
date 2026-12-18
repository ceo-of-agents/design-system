import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DecisionRecordDialog } from './DecisionRecordDialog';

describe('DecisionRecordDialog', () => {
  it('is a read-only dialog named by its title with the summary first and no footer', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <DecisionRecordDialog open onClose={onClose} closeLabel="Close" title="Flat price" summary="One price per seat.">
        <h1>Flat price</h1>
        <p>The body.</p>
      </DecisionRecordDialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Flat price' });
    expect(dialog).toHaveClass('ds-dialog--lg');
    const summary = screen.getByText('One price per seat.');
    expect(summary).toHaveClass('ds-decision-record__summary');
    expect(summary.compareDocumentPosition(screen.getByText('The body.')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(dialog.querySelector('.ds-markdown--no-h1')).not.toBeNull();
    expect(dialog.querySelector('.ds-dialog__actions')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});

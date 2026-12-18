import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DepartmentList, DepartmentRow } from '../DepartmentRow/DepartmentRow';
import { DepartmentsSection, TipBox } from './DepartmentsList';
import { expectNoA11yViolations } from '../_internal/axe';

describe('DepartmentsSection', () => {
  it('names the section, shows the count and opens the org chart', async () => {
    const onOpen = vi.fn();
    render(
      <DepartmentsSection title="Departments" count={2} orgChartLabel="Open org chart" onOpenOrgChart={onOpen} emptyText="No departments yet.">
        <DepartmentList label="Departments">
          <DepartmentRow name="Sam" role="Engineering" />
          <DepartmentRow name="Lee" role="Design" />
        </DepartmentList>
      </DepartmentsSection>,
    );
    expect(screen.getByRole('region', { name: 'Departments' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open org chart' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('shows the empty line without rows', () => {
    render(<DepartmentsSection title="Departments" count={0} orgChartLabel="Open org chart" emptyText="No departments yet." />);
    expect(screen.getByText('No departments yet.')).toBeInTheDocument();
  });
});

describe('TipBox', () => {
  const tip = (extra = {}) => (
    <TipBox heading="Tip" text="Ask for a weekly brief" tooltip="Put this phrase in the message box: Ask for a weekly brief" gotItLabel="Got it" {...extra} />
  );

  it('is a labelled section with a note and the tip as one button', async () => {
    const onUse = vi.fn();
    render(tip({ onUse }));
    expect(screen.getByRole('region', { name: 'Tip' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ask for a weekly brief' }));
    expect(onUse).toHaveBeenCalled();
  });

  it('shows "Next tip" only when asked and announces politely after it', async () => {
    const { rerender } = render(tip());
    expect(screen.queryByRole('button', { name: 'Next tip' })).not.toBeInTheDocument();
    rerender(tip({ nextLabel: 'Next tip', onNext: () => {} }));
    await userEvent.click(screen.getByRole('button', { name: 'Next tip' }));
    expect(screen.getByRole('status')).toHaveTextContent('Ask for a weekly brief');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(tip({ nextLabel: 'Next tip' }));
    await expectNoA11yViolations(container);
  });
});

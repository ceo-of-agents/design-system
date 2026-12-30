import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../_internal/axe';
import { GroupHeading } from '../GroupHeading/GroupHeading';
import { TextList } from './TextList';

const items = ['The oven is booked for Friday.', 'Flour arrives on Monday.', 'The sign is still at the printer.'];

describe('TextList', () => {
  it('is a list with one item per text, in order', async () => {
    const { container } = render(<TextList items={items} />);
    expect(screen.getByRole('list').tagName).toBe('UL');
    expect(screen.getAllByRole('listitem').map((node) => node.textContent)).toEqual(items);
    await expectNoA11yViolations(container);
  });

  it('takes its name from a group heading', async () => {
    const { container } = render(
      <>
        <GroupHeading title="Bakery" note="Updated today" headingId="bakery" />
        <TextList items={items} aria-labelledby="bakery" />
      </>,
    );
    expect(screen.getByRole('list', { name: 'Bakery' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('draws nothing with no items', () => {
    const { container } = render(<TextList items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('passes the class, the ref and attributes to the list', () => {
    const ref = createRef<HTMLUListElement>();
    render(<TextList ref={ref} items={items} className="extra" data-testid="texts" />);
    expect(ref.current).toBe(screen.getByTestId('texts'));
    expect(ref.current).toHaveClass('ds-text-list', 'extra');
  });
});

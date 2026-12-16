import { fireEvent, render, screen } from '@testing-library/react';
import { Avatar } from './Avatar';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Avatar', () => {
  it('is an image named by the name, with initials', () => {
    render(<Avatar name="Ada Park" />);
    const avatar = screen.getByRole('img', { name: 'Ada Park' });
    expect(avatar).toHaveTextContent('AP');
    expect(avatar).toHaveClass('ds-avatar--person', 'ds-avatar--24');
  });

  it('uses given initials and the size and kind classes', () => {
    render(<Avatar kind="department" size={40} name="Design" initials="D" />);
    const avatar = screen.getByRole('img', { name: 'Design' });
    expect(avatar).toHaveTextContent('D');
    expect(avatar).toHaveClass('ds-avatar--department', 'ds-avatar--40');
  });

  it('draws the picture, and falls back to initials when it fails', () => {
    const { container } = render(<Avatar name="Ada Park" src="/ada.png" />);
    const image = container.querySelector('img')!;
    expect(image).toHaveAttribute('src', '/ada.png');
    fireEvent.error(image);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'Ada Park' })).toHaveTextContent('AP');
  });

  it('shows the busy dot with its text only when busy', () => {
    const { rerender } = render(<Avatar name="Design" kind="department" />);
    expect(document.querySelector('.ds-dot')).toBeNull();
    rerender(<Avatar name="Design" kind="department" busy busyText="Working" />);
    expect(document.querySelector('.ds-dot--live')).not.toBeNull();
    expect(screen.getByText('Working')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(
      <div>
        <Avatar name="Ada Park" />
        <Avatar kind="org" size={40} name="Studio" busy busyText="Working" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

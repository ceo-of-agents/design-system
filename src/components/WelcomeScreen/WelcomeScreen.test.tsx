import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { WelcomeScreen } from './WelcomeScreen';

const props = {
  logo: <svg data-testid="mark" />,
  title: 'Welcome to CEO of Agents',
  subtitle: 'Run your own small company of AI helpers by talking to your chief of staff.',
  createLabel: 'Create a new org',
  openLabel: 'Open an existing org',
  hint: 'Create a new one: answer a few questions.',
};

describe('WelcomeScreen', () => {
  it('has one h1, the subtitle and the hint', () => {
    render(<WelcomeScreen {...props} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome to CEO of Agents' })).toBeInTheDocument();
    expect(screen.getByText(props.subtitle)).toBeInTheDocument();
    expect(screen.getByText(props.hint)).toBeInTheDocument();
  });

  it('hides the mark from assistive technology', () => {
    render(<WelcomeScreen {...props} />);
    expect(screen.getByTestId('mark').closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('draws the Logo at 48 when no logo is passed', () => {
    const { container } = render(<WelcomeScreen {...props} logo={undefined} />);
    expect(container.querySelector('.ds-welcome__logo svg')).toHaveClass('ds-logo', 'ds-logo--48');
  });

  it('fires both actions', async () => {
    const onCreate = vi.fn();
    const onOpen = vi.fn();
    render(<WelcomeScreen {...props} onCreate={onCreate} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Create a new org' }));
    await userEvent.click(screen.getByRole('button', { name: 'Open an existing org' }));
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

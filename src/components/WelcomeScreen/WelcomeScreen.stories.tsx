import type { Meta, StoryObj } from '@storybook/react';
import logoMark from '../../../assets/logo-mark.svg?raw';
import { WelcomeScreen } from './WelcomeScreen';

const mark = <img src={`data:image/svg+xml;utf8,${encodeURIComponent(logoMark)}`} alt="" />;

const meta: Meta<typeof WelcomeScreen> = {
  title: 'Organisms/WelcomeScreen',
  tags: ['autodocs'],
  component: WelcomeScreen,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The first screen of the app: the flat mark at 48 on the page, the title, one sentence, one primary and one quiet button, and a hint. No illustration.',
      },
    },
  },
  args: {
    logo: mark,
    title: 'Welcome to CEO of Agents',
    subtitle: 'Run your own small company of AI helpers by talking to your chief of staff.',
    createLabel: 'Create a new org',
    openLabel: 'Open an existing org',
    hint: 'Create a new one: answer a few questions and the app builds it for you in a folder on this computer. Open an existing one: pick the folder of a company you already made.',
  },
};
export default meta;
type Story = StoryObj<typeof WelcomeScreen>;

export const Default: Story = { render: (args) => <div style={{ height: '100vh' }}><WelcomeScreen {...args} /></div> };

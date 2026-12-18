import type { Preview } from '@storybook/react';
import '../fonts.css';
import '../dist/tokens.css';
import '../src/styles.css';
import { theme } from './theme';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    controls: { expanded: true },
    docs: { theme },
    options: { storySort: { order: ['Overview', 'Foundations', 'Components', 'Molecules'] } },
  },
};

export default preview;

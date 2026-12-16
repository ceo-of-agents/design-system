import { useEffect } from 'react';
import type { Decorator, Preview } from '@storybook/react';
import '../fonts.css';
import '../dist/tokens.css';
import '../src/styles.css';

type ThemeChoice = 'light' | 'dark' | 'system';

function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', choice);
}

function ThemeSetter({ choice }: { choice: ThemeChoice }) {
  useEffect(() => applyTheme(choice), [choice]);
  return null;
}

const withTheme: Decorator = (Story, context) => (
  <>
    <ThemeSetter choice={(context.globals['theme'] as ThemeChoice | undefined) ?? 'system'} />
    <Story />
  </>
);

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
          { value: 'system', title: 'System' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'system' },
  decorators: [withTheme],
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    controls: { expanded: true },
    options: { storySort: { order: ['Foundations'] } },
  },
};

export default preview;

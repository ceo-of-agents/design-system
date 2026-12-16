import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.@(ts|tsx)', '../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-essentials', '@storybook/addon-a11y'],
  framework: { name: '@storybook/react-vite', options: {} },
  // The logo tile for the manager, and the fonts for the manager's own @font-face rules.
  staticDirs: ['../assets', { from: '../fonts', to: '/fonts' }],
  core: { disableTelemetry: true },
};

export default config;

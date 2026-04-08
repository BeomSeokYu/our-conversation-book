import type { Preview } from '@storybook/nextjs-vite';
import '../src/app/globals.css';
import '@our-conversation-book/ui/tokens.css';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    options: {
      storySort: {
        order: ['Primitives', 'Blocks'],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    nextjs: {
      appDirectory: true,
    },
    backgrounds: {
      disable: true,
    },
  },
};

export default preview;

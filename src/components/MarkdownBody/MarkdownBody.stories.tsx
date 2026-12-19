import type { Meta, StoryObj } from '@storybook/react';
import { LinkButton } from '../Link/Link';
import { MarkdownBody } from './MarkdownBody';

const meta: Meta<typeof MarkdownBody> = {
  title: 'Organisms/MarkdownBody',
  tags: ['autodocs'],
  component: MarkdownBody,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The look of rendered Markdown in a message or a decision record. It takes rendered elements as children: the design system has no Markdown parser, so the app renders safely (https links only, images as links, raw HTML as text) and passes the result.',
      },
    },
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-measure)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof MarkdownBody>;

export const Default: Story = {
  render: () => (
    <MarkdownBody>
      <h2>What changed</h2>
      <p>
        The sync now runs in the background. Read <a href="https://example.com/notes">the notes</a> and run <code>npm test</code> before you ship.
      </p>
      <ul>
        <li>Faster start</li>
        <li>Clearer errors</li>
      </ul>
      <blockquote>Keep the first release small.</blockquote>
      <pre>
        <code>{'const sync = () => 1;\nsync();'}</code>
      </pre>
      <table>
        <thead>
          <tr><th>Item</th><th>State</th></tr>
        </thead>
        <tbody>
          <tr><td>Editor</td><td>Done</td></tr>
        </tbody>
      </table>
      <hr />
      <p>That is all.</p>
    </MarkdownBody>
  ),
};

export const InlineReferences: Story = {
  name: 'Inline item-code and chapter references',
  render: () => (
    <MarkdownBody>
      <p>
        Waiting on <button type="button" className="ds-markdown__code"><code>TASK-12</code></button> and the decision in{' '}
        <LinkButton variant="reference">Price for the beta</LinkButton>. Earlier we covered <LinkButton variant="reference" handled handledLabel="No longer pending">Merge the login fix</LinkButton>.
      </p>
    </MarkdownBody>
  ),
};

export const HeadingsStacked: Story = {
  name: 'Headings: h1 then h2, table then h1',
  render: () => (
    <MarkdownBody>
      <table>
        <thead>
          <tr><th>Name</th><th>Status</th></tr>
        </thead>
        <tbody>
          <tr><td>Alpha</td><td>Done</td></tr>
        </tbody>
      </table>
      <h1>Release plan</h1>
      <h2>Scope</h2>
      <p>Each heading level has its own margin and line height, so nothing overlaps.</p>
      <h3>Details</h3>
      <h4>Notes</h4>
      <p>Last paragraph.</p>
    </MarkdownBody>
  ),
};

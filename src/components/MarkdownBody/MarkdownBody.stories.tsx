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

const wideTable = (
  <table>
    <thead>
      <tr><th>Section</th><th>Deliverables</th><th>Source</th><th>File</th><th>Note</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>Deliverables</td>
        <td><a href="https://example.com/notes">Release notes</a></td>
        <td>https://example.com/workspaces/harbor-studio/reports/weekly/2026/summary/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f</td>
        <td><code>workspaces/harbor-studio/reports/weekly/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f/summary.md</code></td>
        <td>Ready for a last read before it goes out to the whole team on Friday.</td>
      </tr>
      <tr>
        <td>Open questions</td>
        <td><button type="button" className="ds-markdown__code"><code>TASK-12</code></button></td>
        <td><LinkButton variant="reference">Price for the beta</LinkButton></td>
        <td><code>notes.md</code></td>
        <td>None.</td>
      </tr>
    </tbody>
  </table>
);

export const WideTable: Story = {
  name: 'Table: wider than a narrow message',
  parameters: {
    docs: {
      description: {
        story: 'Words in cells stay whole. A table that does not fit scrolls sideways inside the message, also from the keyboard (focus it, then use the arrow keys). An unbroken URL or path breaks inside a bounded column.',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 'var(--size-timeline-panel)' }}>
      <MarkdownBody>
        <p>This week, by section.</p>
        {wideTable}
        <p>The table scrolls; the message does not.</p>
      </MarkdownBody>
    </div>
  ),
};

const prices = [
  ['Focaccia', 'Bakery', '€ 4,50', '40', 'Gluten'],
  ['Tiramisù', 'Desserts', '€ 6,00', '25', 'Eggs, milk, gluten'],
  ['Seafood platter', 'Main courses', '€ 1 200,50', '12', 'Shellfish, molluscs, fish'],
  ['Lemon sorbet', 'Desserts', '€ 3,00', '30', 'None'],
];

export const TableAmounts: Story = {
  name: 'Table: amounts stay on one line',
  parameters: {
    docs: {
      description: {
        story: 'A cell that is only a number with its symbol or unit does not break at its space, in any column alignment. Headers and text cells wrap as usual.',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 'var(--size-chat-min)' }}>
      {(['left', 'center', 'right'] as const).map((align) => (
        <MarkdownBody key={align}>
          <p>Price aligned {align}.</p>
          <table>
            <thead>
              <tr><th>Product</th><th>Category</th><th style={{ textAlign: align }}>Price</th><th>Pieces per day</th><th>Allergens</th></tr>
            </thead>
            <tbody>
              {prices.map((row) => (
                <tr key={row[0]}>{row.map((cell, i) => <td key={i} style={i === 2 ? { textAlign: align } : undefined}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </MarkdownBody>
      ))}
    </div>
  ),
};

const longCommand = 'npx example-sync --source https://example.com/workspaces/harbor-studio/reports/weekly --output ./build/reports/weekly-summary.md --include-drafts --verbose';
const longUrl = 'https://example.com/workspaces/harbor-studio/reports/weekly/2026/summary/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f6e5d4c3b2a1908f7e6d5c4b3a2918f7e6d5c4b3a291807f6e5d4c3b2a1';

export const LongCodeLines: Story = {
  name: 'Code block: long command and unbroken URL',
  parameters: { docs: { description: { story: 'Long lines wrap inside the block, unbroken strings too. Indentation and line breaks are kept, and copying gives the original text.' } } },
  render: () => (
    <MarkdownBody>
      <p>Run the sync, then open the report.</p>
      <pre>
        <code>{`${longCommand}\n  ${longUrl}`}</code>
      </pre>
    </MarkdownBody>
  ),
};

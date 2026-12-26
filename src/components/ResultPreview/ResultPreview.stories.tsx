import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { AppShell } from '../AppShell/AppShell';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { PageLine } from '../PageLine/PageLine';
import { pictureSrc } from '../Picture/picture-story-kit';
import { ResultPreview } from './ResultPreview';
import type { ResultPreviewProps, ResultPreviewView } from './ResultPreview';

const button = (label: string, icon: IconName) => (
  <IconButton size="sm" label={label}>
    <Icon name={icon} size={16} />
  </IconButton>
);
const documentActions = (
  <>
    {button('Open in the default app', 'external-link')}
    {button('Show in folder', 'folder-open')}
    {button('Close the result', 'close')}
  </>
);
/** A page is never opened outside the app. */
const pageActions = (
  <>
    {button('Show in folder', 'folder-open')}
    {button('Close the result', 'close')}
  </>
);

const panel = <p style={{ padding: 'var(--space-16)', color: 'var(--color-text-muted)' }}>The usual side panel.</p>;

const text = (
  <article>
    <h3 style={{ font: 'var(--font-title)' }}>Three steps</h3>
    {Array.from({ length: 12 }, (_, i) => (
      <p key={i}>
        {i + 1}. The launch starts with the people who asked for it, then opens to everyone once the first answers are in.
      </p>
    ))}
  </article>
);

const sample: Omit<ResultPreviewProps, 'children'> = {
  panel,
  tabsLabel: 'Side area',
  panelTabLabel: 'Panel',
  resultTabLabel: 'Result',
  panelCount: 2,
  panelTabName: 'Panel, 2 waiting on you',
  title: 'Launch plan',
  meta: 'Document, by Sam, last changed at 10:42',
  actions: documentActions,
};

/** The side area of the shell at a width of its own. */
function Area({ width = 'var(--size-preview-min)', ...props }: Partial<ResultPreviewProps> & { width?: string }) {
  return (
    <div style={{ width, height: 'var(--size-viewport)', maxHeight: '100vh', background: 'var(--color-bg-side)' }}>
      <ResultPreview {...sample} {...props}>
        {props.children ?? text}
      </ResultPreview>
    </div>
  );
}

const meta: Meta<typeof ResultPreview> = {
  title: 'Organisms/Result preview',
  tags: ['autodocs'],
  component: ResultPreview,
  parameters: {
    docs: {
      story: { inline: false },
      description: {
        component:
          'The side area with a result: the Panel and Result tabs, the title and meta, one optional line and a body with its own scroll. Put it in `AppShell` `side` with `sideKind="preview"`, and keep it there with `open={false}` when no result is open, so the panel content is never remounted.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ResultPreview>;

export const Document360: Story = { name: 'Document at 360', render: () => <Area /> };
export const Document644: Story = { name: 'Document at 644', render: () => <Area width="644px" /> };
export const PanelTab: Story = { name: 'Panel tab', render: () => <Area defaultView="panel" /> };
export const Loading: Story = { render: () => <Area status="loading" loadingLabel="Loading Launch plan" meta="Document, by Sam" /> };

export const NotFound: Story = {
  name: 'Not found',
  render: () => (
    <Area
      status="message"
      message={{ title: 'This file is no longer here. It may have been moved or deleted.', actionLabel: 'Ask Robin to find it', onAction: () => undefined }}
    />
  ),
};
export const TooLarge: Story = {
  name: 'Too large',
  render: () => (
    <Area status="message" message={{ title: 'This file is 62 MB, too large to show here.', actionLabel: 'Open in the default app', onAction: () => undefined }} />
  ),
};
export const EmptyFile: Story = {
  name: 'Empty file',
  render: () => <Area status="message" message={{ tone: 'empty', title: 'This file is empty.' }} />,
};

export const BeingChanged: Story = { name: 'Being changed', render: () => <Area working meta="Sam is working on it" /> };

const isolatedSentence = 'Isolated page: no internet and no access to your files';
/** Stands for the native page the app places over the body. */
const nativePage = <div style={{ height: '100%', background: 'var(--color-bg-raised)' }} />;
const pageArea = (props: Partial<ResultPreviewProps>) => (
  <Area title="Price page" meta="Page, by Sam" actions={pageActions} bodyLayout="fill" {...props}>
    {nativePage}
  </Area>
);

export const Isolated: Story = { render: () => pageArea({ notice: <PageLine isolated={isolatedSentence} /> }) };
export const IsolatedNewVersion: Story = {
  name: 'Page with new version',
  render: () =>
    pageArea({
      notice: <PageLine isolated={isolatedSentence} newVersion="There is a new version" updateLabel="Update" onUpdate={() => undefined} />,
    }),
};
export const AsksForInternet: Story = {
  name: 'Page that asks for the internet',
  render: () =>
    pageArea({
      notice: (
        <>
          <PageLine isolated={isolatedSentence} newVersion="There is a new version" updateLabel="Update" onUpdate={() => undefined} />
          <Banner tone="neutral">This page asks for the internet, so part of it may be missing.</Banner>
        </>
      ),
    }),
};
export const PageStopped: Story = {
  name: 'Page stopped',
  render: () =>
    pageArea({
      notice: <PageLine isolated={isolatedSentence} />,
      status: 'message',
      message: { title: 'This page stopped responding, so the app closed it.', actionLabel: 'Open it again', onAction: () => undefined },
    }),
};

const pager = { position: '2 of 3', previousLabel: 'Previous', nextLabel: 'Next', onPrevious: () => undefined, onNext: () => undefined };
const picture = <img src={pictureSrc.chart} alt="Orders by month, from 120 in July to 310 in December" />;
const pictureActions = (
  <>
    {button('Enlarge', 'expand')}
    {button('Light background', 'glasses')}
    {button('More actions', 'more')}
    {button('Close the result', 'close')}
  </>
);

export const Picture: Story = {
  render: () => (
    <Area title="2. Orders by month" meta="Picture, by Sam" actions={pictureActions} pager={pager}>
      {picture}
    </Area>
  ),
};

export const LongText: Story = {
  name: 'Long text at 360',
  render: () => (
    <Area
      tabsLabel="Area laterale"
      panelTabLabel="Pannello"
      resultTabLabel="Risultato"
      panelCount={128}
      panelTabName="Pannello, 128 in attesa di te"
      title="3. Ordini mese per mese e zona per zona, a confronto con l'anno scorso"
      meta="Immagine, di Sam (Ingegneria e assistenza ai clienti), ultima modifica alle 10:42"
      actions={pictureActions}
      pager={{ position: '3 di 128', previousLabel: 'Precedente', nextLabel: 'Successivo', onPrevious: () => undefined }}
      notice="Pagina isolata: senza internet e senza accesso ai tuoi file, per la tua sicurezza"
    >
      {picture}
    </Area>
  ),
};

function Shell() {
  const [open, setOpen] = useState(true);
  const [view, setView] = useState<ResultPreviewView>('result');
  const [width, setWidth] = useState<number | null>(null);
  const [panelWidth, setPanelWidth] = useState<number | null>(null);
  const resize = { label: 'Side panel width', valueText: (px: number) => `${px} pixels` };
  const block = (name: string) => <div style={{ padding: 'var(--space-16)', color: 'var(--color-text-muted)' }}>{name}</div>;
  return (
    <div style={{ height: 'var(--size-viewport)', maxHeight: '100vh' }}>
      <AppShell
        rail={<div style={{ height: '100%', background: 'var(--color-bg-side)' }} />}
        topBar={<header style={{ height: 'var(--size-topbar)' }}>{block('Top bar')}</header>}
        sideOpen
        sideLabel="Side panel"
        sideKind={open ? 'preview' : 'panel'}
        sideResize={{ ...resize, width: panelWidth, onCommit: setPanelWidth }}
        previewResize={{ ...resize, width, onCommit: setWidth }}
        announcements={{ preview: open ? 'Result open: Launch plan' : '' }}
        side={
          <ResultPreview
            {...sample}
            open={open}
            view={view}
            onViewChange={setView}
            onEscape={() => setOpen(false)}
            actions={
              <IconButton size="sm" label="Close the result" onClick={() => setOpen(false)}>
                <Icon name="close" size={16} />
              </IconButton>
            }
          >
            {text}
          </ResultPreview>
        }
      >
        <div style={{ padding: 'var(--space-16)' }}>
          <Button onClick={() => setOpen((now) => !now)}>{open ? 'Hide the result' : 'Show the result'}</Button>
        </div>
      </AppShell>
    </div>
  );
}

export const InTheShell: Story = { name: 'In the shell', render: () => <Shell /> };

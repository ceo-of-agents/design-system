import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react';
import { Counter } from '../Badge/Badge';
import { EmptyState } from '../EmptyState/EmptyState';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Skeleton, SkeletonGroup } from '../Skeleton/Skeleton';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tab, TabList, TabPanel, Tabs, useTabPanelProps } from '../Tabs/Tabs';
import { cx, mergeRefs } from '../_internal/refs';
import { TruncationTooltip } from '../_internal/truncation';

export type ResultPreviewView = 'panel' | 'result';

export interface ResultPreviewMessage {
  /** `error` (default) has the danger icon; `empty` is a title alone. */
  tone?: 'error' | 'empty';
  /** What is wrong, as one sentence. */
  title: string;
  body?: string;
  /** At most one button. */
  actionLabel?: string;
  onAction?: () => void;
}

export interface ResultPreviewPager {
  /** "2 of 3". */
  position: string;
  previousLabel: string;
  nextLabel: string;
  /** Without it the button is unavailable (first result); it keeps focus. */
  onPrevious?: () => void;
  onNext?: () => void;
}

export interface ResultPreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  /**
   * False draws the panel content alone: no tabs, no result. Keep this component around the panel at all times and
   * toggle `open`, so the panel content is never remounted. Default true.
   */
  open?: boolean;
  /** The usual side panel content, under the Panel tab. */
  panel: ReactNode;
  /** Controlled selected view. */
  view?: ResultPreviewView;
  /** Initial view when not controlled. Default `result`. */
  defaultView?: ResultPreviewView;
  onViewChange?: (view: ResultPreviewView) => void;
  /** Accessible name of the tab list. */
  tabsLabel: string;
  panelTabLabel: string;
  resultTabLabel: string;
  /** What waits on the person, on the Panel tab. 0 draws nothing. */
  panelCount?: number;
  /** Accessible name of the Panel tab with its count ("Panel, 2 waiting on you"). */
  panelTabName?: string;
  /**
   * The buttons at the end of the header, usually `IconButton size="sm"`: for a document open in the default app, show
   * in folder and close; a page has no open button.
   */
  actions?: ReactNode;
  /** The result's title, one line. */
  title?: string;
  /** The title heading, focusable by script: focus it when the result was opened from the keyboard. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** "Document, by Sam, last changed at 10:42". */
  meta?: ReactNode;
  /** An agent is working on it: the teal mark before `meta`. */
  working?: boolean;
  /** Under the header: a sentence, a `PageLine`, a `Banner`, or several of them one under the other. */
  notice?: ReactNode;
  /** Previous, next and the count, when the answer has several results. */
  pager?: ResultPreviewPager;
  /** `ready` (default) shows `children`; `loading` a skeleton after the spinner delay; `message` shows `message`. */
  status?: 'ready' | 'loading' | 'message';
  /** Names the skeleton ("Loading Launch plan"). */
  loadingLabel?: string;
  message?: ResultPreviewMessage;
  /** `column` (default) pads and centres a readable column; `fill` gives the content the whole body. */
  bodyLayout?: 'column' | 'fill';
  /** The scrolling body element: its rectangle, and its scroll position, which is left to the app. */
  bodyRef?: Ref<HTMLDivElement>;
  /** Escape with focus in the preview (not in the panel content). It does not reach anything behind. */
  onEscape?: () => void;
  /** The result. It stays mounted while the Panel tab is chosen. */
  children?: ReactNode;
}

function PanelView({ open, children }: { open: boolean; children: ReactNode }) {
  const tab = useTabPanelProps('panel');
  return (
    <div {...(open ? tab : null)} className="ds-result-preview__panel">
      {children}
    </div>
  );
}

/**
 * The side area with a result in it: tabs for the usual panel and the result, the result's title and meta, an optional
 * line under them, and a body with its own scroll. It fills the side area of an `AppShell` with `sideKind="preview"`.
 */
export const ResultPreview = forwardRef<HTMLDivElement, ResultPreviewProps>(function ResultPreview(
  {
    open = true,
    panel,
    view,
    defaultView = 'result',
    onViewChange,
    tabsLabel,
    panelTabLabel,
    resultTabLabel,
    panelCount = 0,
    panelTabName,
    actions,
    title,
    titleRef,
    meta,
    working = false,
    notice,
    pager,
    status = 'ready',
    loadingLabel,
    message,
    bodyLayout = 'column',
    bodyRef,
    onEscape,
    children,
    className,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const body = useRef<HTMLDivElement | null>(null);
  const setBody = useMemo(() => mergeRefs(body, bodyRef), [bodyRef]);
  // The page had the focus and a message took its place (the app ended the page): its button takes it.
  useLayoutEffect(() => {
    if (status === 'message' && body.current && document.activeElement === body.current) body.current.querySelector('button')?.focus();
  }, [status]);
  const escape = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (!open || !onEscape || event.key !== 'Escape' || event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest('.ds-result-preview__panel')) return;
    event.preventDefault();
    event.stopPropagation();
    onEscape();
  };
  const step = (label: string, icon: 'chevron-left' | 'chevron-right', go: (() => void) | undefined) => (
    <IconButton size="sm" label={label} aria-disabled={go ? undefined : true} onClick={go}>
      <Icon name={icon} size={16} />
    </IconButton>
  );
  return (
    <div {...rest} ref={ref} onKeyDown={escape} className={cx('ds-result-preview', !open && 'ds-result-preview--closed', className)}>
      <Tabs variant="underline" value={view} defaultValue={defaultView} onValueChange={(next) => onViewChange?.(next as ResultPreviewView)}>
        {open ? (
          <div className="ds-result-preview__head">
            <TabList aria-label={tabsLabel} className="ds-result-preview__tabs">
              <Tab value="panel" aria-label={panelCount > 0 ? panelTabName : undefined}>
                {panelTabLabel}
                <Counter count={panelCount} tone="soft" />
              </Tab>
              <Tab value="result">{resultTabLabel}</Tab>
            </TabList>
            {actions ? <div className="ds-result-preview__actions">{actions}</div> : null}
          </div>
        ) : null}
        <PanelView open={open}>{panel}</PanelView>
        {open ? (
          <TabPanel value="result" className="ds-result-preview__result" tabIndex={-1}>
            <div className="ds-result-preview__about">
              <h2 ref={titleRef} tabIndex={-1} className="ds-result-preview__title">
                <TruncationTooltip content={title} watch={title}>
                  <span className="ds-result-preview__title-text">{title}</span>
                </TruncationTooltip>
              </h2>
              {meta ? (
                <p className="ds-result-preview__meta">
                  {working ? (
                    <span className="ds-result-preview__mark">
                      <StatusMark tone="working" />
                    </span>
                  ) : null}
                  <span>{meta}</span>
                </p>
              ) : null}
              {pager ? (
                <div className="ds-result-preview__pager">
                  {step(pager.previousLabel, 'chevron-left', pager.onPrevious)}
                  <span className="ds-result-preview__position">{pager.position}</span>
                  {step(pager.nextLabel, 'chevron-right', pager.onNext)}
                </div>
              ) : null}
            </div>
            {notice ? <div className="ds-result-preview__notice">{notice}</div> : null}
            <div ref={setBody} tabIndex={0} className={cx('ds-result-preview__body', `ds-result-preview__body--${bodyLayout}`)}>
              {status === 'loading' ? (
                <SkeletonGroup label={loadingLabel ?? ''} className="ds-result-preview__loading">
                  <Skeleton variant="title" width="60%" />
                  <Skeleton />
                  <Skeleton />
                  <Skeleton width="80%" />
                </SkeletonGroup>
              ) : status === 'message' && message ? (
                <EmptyState
                  variant={message.tone === 'empty' ? 'panel' : 'error'}
                  title={message.title}
                  body={message.body}
                  actionLabel={message.actionLabel}
                  onAction={message.onAction}
                />
              ) : (
                children
              )}
            </div>
          </TabPanel>
        ) : null}
      </Tabs>
    </div>
  );
});

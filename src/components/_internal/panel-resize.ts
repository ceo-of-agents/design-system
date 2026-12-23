import { createContext, useContext } from 'react';

/** `none` outside a shell with a resizable side panel; `resizing` while the panel's width is being dragged or animated. */
export type PanelResize = 'none' | 'idle' | 'resizing';

export const PanelResizeContext = createContext<PanelResize>('none');

export const useIsPanelResizing = (): boolean => useContext(PanelResizeContext) === 'resizing';

/** True inside a shell whose side panel can change width, so content must re-measure what depends on width. */
export const useCanPanelResize = (): boolean => useContext(PanelResizeContext) !== 'none';

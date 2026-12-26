import { sideLayout, defaultPreviewWidth } from './side-layout';

const at = (windowWidth: number, savedWidth: number | null = null, timelineOpen = false, sideOpen = true) =>
  sideLayout({ bodyWidth: windowWidth - 72, savedWidth, timelineOpen, sideOpen });

describe('sideLayout', () => {
  // window, timeline open, docks, min, max, chat at default, chat at maximum
  it.each([
    [960, false, false, 256, 360, 508, 448],
    [960, true, false, 256, 360, 508, 448],
    [1280, false, false, 256, 480, 828, 648],
    [1440, false, true, 256, 480, 988, 808],
    [1440, true, true, 256, 368, 628, 560],
  ])('window %i, timeline open %s', (windowWidth, open, docks, min, max, chatAtDefault, chatAtMax) => {
    const layout = at(windowWidth, null, open);
    expect(layout).toMatchObject({ timelineDocks: docks, min, max, width: 300 });
    const chat = (width: number) => windowWidth - 72 - 80 - width - (open && docks ? 360 : 0);
    expect(chat(layout.width)).toBe(chatAtDefault);
    expect(chat(layout.max)).toBe(chatAtMax);
    expect(layout.chatMin).toBe(open && docks ? 560 : 448);
  });

  it('keeps the chosen width inside the range', () => {
    expect(at(1280, 400).width).toBe(400);
    expect(at(1280, 100).width).toBe(256);
    expect(at(1280, -5).width).toBe(256);
    expect(at(1280, 9000).width).toBe(480);
    expect(at(960, 480).width).toBe(360);
    expect(at(1280, 333.6).width).toBe(334);
  });

  it('uses the default for a value that is not a finite number', () => {
    for (const saved of [null, NaN, Infinity, -Infinity, '400' as unknown as number, undefined as unknown as number]) {
      expect(at(1280, saved).width).toBe(300);
    }
  });

  it('decides docking without looking at the chosen width', () => {
    for (const saved of [256, 300, 480]) {
      expect(at(1372, saved, true).timelineDocks).toBe(true);
      expect(at(1371, saved, true).timelineDocks).toBe(false);
    }
    expect(at(1072, null, false, false).timelineDocks).toBe(true);
    expect(at(1071, null, false, false).timelineDocks).toBe(false);
  });

  it('gives the panel space first when the timeline opens, down to the default', () => {
    expect(at(1372, 480, true)).toMatchObject({ max: 300, width: 300 });
  });

  it('never goes under the minimum, where there is no choice left', () => {
    expect(at(700, 400)).toMatchObject({ min: 256, max: 256, width: 256 });
    expect(sideLayout({ bodyWidth: NaN, savedWidth: 400, timelineOpen: false, sideOpen: true }).width).toBe(256);
  });
});

describe('sideLayout for a result preview', () => {
  const at = (window: number, over: Partial<Parameters<typeof sideLayout>[0]> = {}) =>
    sideLayout({ bodyWidth: window - 72, savedWidth: null, timelineOpen: false, sideOpen: true, sideKind: 'preview', ...over });

  it.each([
    [960, 360],
    [1280, 564],
    [1440, 644],
    [1920, 720],
  ])('at a %i window the default is %i', (window, width) => {
    expect(at(window).width).toBe(width);
  });

  it('goes from 360 to what leaves the chat its floor, and keeps the chosen width inside it', () => {
    expect(at(1280)).toMatchObject({ min: 360, max: 680, chatMin: 448 });
    expect(at(1280, { savedWidth: 2000 }).width).toBe(680);
    expect(at(1280, { savedWidth: 100 }).width).toBe(360);
    expect(at(1280, { savedWidth: Number.NaN }).width).toBe(564);
  });

  it('the timeline docks only with 480 left for the result, from a 1552 window', () => {
    expect(at(1551, { timelineOpen: true }).timelineDocks).toBe(false);
    expect(at(1552, { timelineOpen: true })).toMatchObject({ timelineDocks: true, max: 480, width: 480, chatMin: 560 });
    expect(at(1551, { timelineOpen: true }).max).toBe(951);
  });

  it('the default reset is half of the chat plus side area, at most 720', () => {
    expect(defaultPreviewWidth(1208, false, 360, 680)).toBe(564);
    expect(defaultPreviewWidth(1848, false, 360, 1320)).toBe(720);
  });

  it('a hidden side area does not hold the timeline back', () => {
    expect(at(1080, { sideOpen: false }).timelineDocks).toBe(true);
  });
});

import { createReadingAnchor } from './reading-anchor';

/**
 * A scroller 100 px tall at the top of the window, with one line per paragraph. `heights` are the line heights now;
 * boxes are worked out from them and from `scrollTop`, as layout would.
 */
function layout(count: number) {
  const scroller = document.createElement('div');
  const lines = Array.from({ length: count }, (_, i) => {
    const p = document.createElement('p');
    p.textContent = `line ${i}`;
    scroller.append(p);
    return p;
  });
  document.body.append(scroller);
  const heights = new Map<Element, number>(lines.map((line) => [line, 40]));
  const box = (top: number, height: number) => ({ top, bottom: top + height, left: 0, right: 200, width: 200, height, x: 0, y: top }) as DOMRect;
  const boxOf = (element: Element) => {
    let top = -scroller.scrollTop;
    for (const line of scroller.children) {
      if (line === element) return box(top, heights.get(line)!);
      top += heights.get(line)!;
    }
    return box(0, 0);
  };
  scroller.getBoundingClientRect = () => box(0, 100);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxOf(this);
  });
  Range.prototype.getBoundingClientRect = function (this: Range) {
    return boxOf(this.startContainer.parentElement!);
  };
  return { scroller, lines, heights };
}

afterEach(() => {
  vi.restoreAllMocks();
  delete (Range.prototype as Partial<Range>).getBoundingClientRect;
  document.body.innerHTML = '';
});

describe('createReadingAnchor', () => {
  it('keeps the top line at its height when the lines above grow or shrink', () => {
    const { scroller, lines, heights } = layout(8);
    scroller.scrollTop = 90; // the third line starts 10 px above the edge
    const anchor = createReadingAnchor(scroller);
    heights.set(lines[0]!, 60);
    heights.set(lines[1]!, 50);
    expect(anchor.restore()).toBe(30);
    expect(scroller.scrollTop).toBe(120);
    heights.set(lines[0]!, 40);
    expect(anchor.restore()).toBe(-20);
    expect(scroller.scrollTop).toBe(100);
    anchor.dispose();
  });

  it('does nothing at the top', () => {
    const { scroller, lines, heights } = layout(8);
    const anchor = createReadingAnchor(scroller);
    heights.set(lines[0]!, 90);
    expect(anchor.restore()).toBe(0);
    expect(scroller.scrollTop).toBe(0);
    anchor.dispose();
  });

  it('falls back when the remembered line is taken out of the document', () => {
    const { scroller, lines, heights } = layout(8);
    scroller.scrollTop = 90;
    const anchor = createReadingAnchor(scroller);
    lines[2]!.remove();
    heights.set(lines[0]!, 60);
    // The line after it stands in: it stays where it was.
    expect(anchor.restore()).toBe(-20);
    lines.forEach((line) => line.remove());
    expect(() => anchor.restore()).not.toThrow();
    anchor.dispose();
  });

  it('holds on to absolutely placed rows, as in a virtual list, and passes over sticky ones', () => {
    const { scroller, lines, heights } = layout(8);
    lines.forEach((line) => (line.style.position = 'absolute'));
    lines[2]!.style.position = 'sticky';
    scroller.scrollTop = 90;
    const anchor = createReadingAnchor(scroller);
    heights.set(lines[2]!, 70);
    expect(anchor.restore()).toBe(30);
    anchor.dispose();
  });

  it('forgets its place after dispose', () => {
    const { scroller, lines, heights } = layout(8);
    scroller.scrollTop = 90;
    const anchor = createReadingAnchor(scroller);
    anchor.dispose();
    heights.set(lines[0]!, 90);
    expect(anchor.restore()).toBe(0);
  });

  it('takes the reading edge from `top`, and the box top when it is above the box or not a number', () => {
    for (const [top, expected] of [[36, 110], [-20, 90 + 20], [NaN, 90 + 20]] as const) {
      const { scroller, lines, heights } = layout(8);
      scroller.scrollTop = 90;
      const anchor = createReadingAnchor(scroller, { top: () => top });
      // Line 4 starts at 30: under the sticky 36 it is the one being read. Growth below the plain top line counts only then.
      heights.set(lines[2]!, 60);
      expect(anchor.restore()).toBe(top === 36 ? 20 : 0);
      expect(scroller.scrollTop).toBe(top === 36 ? expected : 90);
      anchor.dispose();
      document.body.innerHTML = '';
    }
  });

  it('keeps the same line through consecutive resizes, clamped or not, until the reader scrolls', async () => {
    const { scroller, lines, heights } = layout(8);
    let width = 256;
    Object.defineProperty(scroller, 'clientWidth', { get: () => width });
    const total = () => lines.reduce((sum, line) => sum + heights.get(line)!, 0);
    Object.defineProperty(scroller, 'clientHeight', { get: () => 100 });
    Object.defineProperty(scroller, 'scrollHeight', { get: () => Math.max(100, total()) });
    // As a browser does, `scrollTop` stays inside the content.
    let top = 0;
    Object.defineProperty(scroller, 'scrollTop', {
      get: () => Math.min(top, total() - 100),
      set: (value: number) => (top = Math.max(0, Math.min(value, total() - 100))),
    });
    scroller.scrollTop = 90;
    const anchor = createReadingAnchor(scroller);
    const resize = (next: number, height: number) => {
      width = next;
      lines.forEach((line) => heights.set(line, height));
      top = scroller.scrollTop; // clamped by layout
      scroller.dispatchEvent(new Event('scroll'));
      anchor.restore();
    };
    // So wide that everything nearly fits: the correction cannot be made in full.
    resize(480, 13);
    expect(scroller.scrollTop).toBe(4);
    await new Promise((r) => setTimeout(r, 80));
    // A change that does not move the held line keeps it.
    lines[7]!.setAttribute('data-time', '2 min');
    await new Promise((r) => setTimeout(r, 40));
    resize(256, 40);
    expect(scroller.scrollTop).toBe(90);
    // The reader scrolls: from here the line at the new top is held.
    scroller.scrollTop = 170;
    scroller.dispatchEvent(new Event('scroll'));
    await new Promise((r) => setTimeout(r, 40));
    resize(300, 20);
    expect(scroller.scrollTop).toBe(60);
    anchor.dispose();
  });

  it('treats a change of padding alone as a resize, and corrects a late row measure with it', async () => {
    const { scroller, lines, heights } = layout(8);
    Object.defineProperty(scroller, 'clientWidth', { get: () => 600 });
    scroller.style.paddingLeft = '40px';
    scroller.scrollTop = 90;
    const anchor = createReadingAnchor(scroller);
    scroller.style.paddingLeft = '24px';
    heights.set(lines[0]!, 60);
    // The change of the padding is itself a mutation: with a resize pending it must not move the mark.
    await new Promise((r) => setTimeout(r, 40));
    expect(anchor.restore()).toBe(20);
    // Rows measured again in the next frame still belong to that resize.
    heights.set(lines[1]!, 50);
    lines[1]!.setAttribute('data-measured', '');
    await new Promise((r) => setTimeout(r, 25));
    expect(scroller.scrollTop).toBe(120);
    anchor.dispose();
  });
});

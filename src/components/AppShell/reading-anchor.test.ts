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
});

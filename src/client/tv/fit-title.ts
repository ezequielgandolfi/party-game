const LARGEST = 48;
const SMALLEST = 40;

/** Makes a title smaller until it fits, or puts it on two lines of about the same length. */
export function fitTitle(el: HTMLElement, room: number) {
  const text = el.textContent!;
  const pen = document.createElement('canvas').getContext('2d')!;
  const width = (part: string) => pen.measureText(part).width;
  void document.fonts.load(`${LARGEST}px Chango`).then(() => {
    pen.font = `${LARGEST}px Chango`;
    let lines = [text];
    if ((width(text) * SMALLEST) / LARGEST > room) {
      const words = text.split(' ');
      const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
      const longest = (parts: string[]) => Math.max(...parts.map(width));
      if (splits.length) lines = splits.reduce((a, b) => (longest(b) < longest(a) ? b : a));
      el.innerText = lines.join('\n');
    }
    el.dataset.lines = String(lines.length);
    el.style.fontSize = `${Math.floor(Math.min(lines.length > 1 ? SMALLEST : LARGEST, (LARGEST * room) / Math.max(...lines.map(width))))}px`;
  });
  return el;
}

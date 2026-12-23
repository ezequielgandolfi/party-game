import { h } from '../lib/dom.ts';

/** Where something is on the 1920x1080 stage, whatever the size of the TV. */
export function placeOf(el: Element) {
  const stage = el.closest('.stage')!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = stage.width / 1920;
  return { x: (r.left + r.width / 2 - stage.left) / scale, y: (r.top + r.height / 2 - stage.top) / scale };
}

/** Moves `what` in an arc from the centre of one element to another, and removes it when it arrives. */
export function fly(root: HTMLElement, what: HTMLElement, from: Element, to: Element, ms = 700) {
  const a = placeOf(from);
  const b = placeOf(to);
  const holder = h('div', { style: 'position:absolute;left:0;top:0;z-index:20;pointer-events:none' }, h('div', { style: 'position:absolute;transform:translate(-50%,-50%)' }, what));
  root.append(holder);
  const at = (x: number, y: number, turn: number, size: number) => `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})`;
  const move = holder.animate([
    { transform: at(a.x, a.y, 0, 0.8) },
    { transform: at((a.x + b.x) / 2, Math.min(a.y, b.y) - 60, 8, 1.15) },
    { transform: at(b.x, b.y, 0, 0.8) },
  ], { duration: ms, easing: 'ease-in-out' });
  return new Promise<void>((done) => {
    move.onfinish = move.oncancel = () => {
      holder.remove();
      done();
    };
  });
}

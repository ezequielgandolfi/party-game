import { h } from '../lib/dom.ts';
import './stick.css';

const DEAD_ZONE = 0.09;
const REACH = 0.32;

interface StickOptions {
  label: string;
  /** How many directions there are. */
  sides: 4 | 8;
  /** How many degrees the thumb may go past the border between two directions before the new one counts. */
  sticky?: number;
  /** Gets 1 for the right and then clockwise, or 0 in the middle and after letting go. Often gets the same one again. */
  onMove(direction: number): void;
}

/** A round stick to steer with the thumb. The game gives it a size. */
export function stick({ label, sides, sticky = 0, onMove }: StickOptions) {
  const knob = h('i');
  const pad = h('div.stick', { 'aria-label': label }, knob);
  const slice = 360 / sides;
  let finger: number | undefined;
  let direction = 0;
  const directionAt = (degrees: number) => {
    const off = Math.abs(((degrees - (direction - 1) * slice + 540) % 360) - 180);
    if (direction && off < slice / 2 + sticky) return direction;
    return ((Math.round(degrees / slice) + sides) % sides) + 1;
  };
  const follow = (e: PointerEvent) => {
    const box = pad.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5];
    const far = Math.hypot(x, y);
    const reach = Math.min(1, REACH / (far || 1));
    knob.style.transform = `translate(${x * reach * box.width}px, ${y * reach * box.height}px)`;
    direction = far < DEAD_ZONE ? 0 : directionAt((Math.atan2(y, x) * 180) / Math.PI);
    onMove(direction);
  };
  const release = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = undefined;
    knob.style.transform = '';
    direction = 0;
    onMove(0);
  };
  pad.addEventListener('pointerdown', (e) => {
    if (finger !== undefined) return;
    finger = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    follow(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === finger && follow(e));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, release as EventListener);
  return pad;
}

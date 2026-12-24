import { FIELD } from '../../games/dogs/levels.ts';
import { MEADOWS, MOST_STARS, type DogsEnd, type DogsPhone } from '../../games/dogs/view.ts';
import { DOG_COLORS, dogArt, meadowArt, STAR } from '../lib/dogs.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import './dogs.css';

const SEND_MS = 90;
const BARK_MS = 5000;

const meadow: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const d = first.view.data as DogsPhone;
  const clock = timeBar(root);
  const map = mapPicker({ ...FIELD, art: meadowArt(d.ground), places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  const dogs = d.dogs.map(({ index, x, y }) => ({ index, x, y, held: undefined as number | undefined, el: h('div.dogs-mark', { style: `background:${DOG_COLORS[index]}`, html: dogArt(DOG_COLORS[index]) }) }));
  sheet.append(...dogs.map((dog) => dog.el));
  const text = h('div.dogs-text');
  const bark = h('button.dogs-bark', { onclick: () => woof() }, 'Bark!') as HTMLButtonElement;
  root.append(h('div.dogs-body', {}, h('div.dogs-map', {}, map.el), h('div.dogs-panel', {}, text, bark)));

  let stage = d.stage;
  let resting = false;
  const draw = () => {
    for (const { el, x, y } of dogs) {
      el.style.left = `${(100 * x) / FIELD.width}%`;
      el.style.top = `${(100 * y) / FIELD.height}%`;
    }
  };
  function woof() {
    if (resting || stage !== 'play') return;
    resting = true;
    bark.disabled = true;
    ctx.act('bark');
    setTimeout(() => {
      resting = false;
      bark.disabled = stage !== 'play';
    }, BARK_MS);
  }

  const timers = new Map<number, number>();
  const sent = new Map<number, number>();
  /** Sends only the latest place, and never too often. */
  function send(dog: (typeof dogs)[number]) {
    if (timers.has(dog.index)) return;
    timers.set(dog.index, window.setTimeout(() => {
      timers.delete(dog.index);
      sent.set(dog.index, Date.now());
      ctx.act('run', [dog.index, Math.round(dog.x), Math.round(dog.y)]);
    }, Math.max(0, SEND_MS - (Date.now() - (sent.get(dog.index) ?? 0)))));
  }
  const where = (e: PointerEvent) => {
    const box = sheet.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * FIELD.width, ((e.clientY - box.top) / box.height) * FIELD.height];
  };
  function lead(dog: (typeof dogs)[number], e: PointerEvent) {
    const [x, y] = where(e);
    [dog.x, dog.y] = [Math.max(0, Math.min(FIELD.width, x)), Math.max(0, Math.min(FIELD.height, y))];
    draw();
    send(dog);
  }
  map.el.addEventListener('pointerdown', (e) => {
    if (stage !== 'play') return;
    const [x, y] = where(e);
    const free = dogs.filter((dog) => dog.held === undefined).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    if (!free.length) return;
    free[0].held = e.pointerId;
    map.el.setPointerCapture?.(e.pointerId);
    lead(free[0], e);
  });
  map.el.addEventListener('pointermove', (e) => {
    const dog = dogs.find((one) => one.held === e.pointerId);
    if (dog) lead(dog, e);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    map.el.addEventListener(type, (e) => {
      const dog = dogs.find((one) => one.held === (e as PointerEvent).pointerId);
      if (dog) dog.held = undefined;
    });
  }
  draw();

  return (state) => {
    clock.set(state.view.timer);
    const now = state.view.data as DogsPhone;
    stage = now.stage;
    bark.disabled = resting || stage !== 'play';
    replace(text, ...(stage === 'result' ? [h('b.display', {}, now.stars ? `${now.stars} of ${MOST_STARS} stars` : 'Too few sheep'), h('span', {}, `You brought ${now.brought}`)]
      : [h('b', {}, dogs.length > 1 ? 'Drag your two dogs' : 'Drag your dog'), h('span', {}, stage === 'ready' ? 'Wait for the whistle' : now.brought ? `You brought ${now.brought}` : 'Get behind the sheep')]));
    map.resize();
  };
};

const final: Screen = (root, first, ctx) => {
  const { won, stars, number, team } = first.view.data as DogsEnd;
  const mine = team.find((t) => t.id === first.me.id)?.brought ?? 0;
  root.append(h('div.score', {}, h('p', {}, won ? 'Good dog!' : 'The sheep won'), h('div.dogs-final', {}, h('i', { html: STAR }), h('div.display', {}, String(stars))),
    h('p', {}, `of ${MEADOWS * MOST_STARS} stars. You brought ${mine} sheep home.`)));
  if (!won) root.append(h('button.big', { onclick: () => ctx.act('retry') }, `Retry meadow ${number}`));
  if (first.me.vip) {
    const lobby = toLobby(ctx);
    if (!won) lobby.className = 'quiet';
    root.append(lobby);
  }
};

export const dogsScreens: Record<string, Screen> = {
  'dogs:intro': introScreen,
  'dogs:meadow': meadow,
  'dogs:final': final,
};

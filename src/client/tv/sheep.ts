import { FIELD, FLAG, PLACES, type Flock, type SheepTv } from '../../games/sheep/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replay } from '../lib/dom.ts';
import { DOG, PLACE_ART, SHEEP } from '../lib/sheep.ts';
import { finalScene, introScene, roundTag, scoresScene } from './common.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import './sheep.css';

const data = (s: TvState) => s.view.data as SheepTv;
/** A little longer than the time between two positions, so sheep never stop in between. */
const GLIDE_MS = 130;
const HALF = { x: 60, y: 54 };

interface Walker {
  el: HTMLElement;
  x: number;
  y: number;
  from: [number, number];
  to: [number, number];
  since: number;
  flags: number;
  layer: number;
}

const walker = (el: HTMLElement): Walker => ({ el, x: 0, y: 0, from: [0, 0], to: [0, 0], since: 0, flags: -1, layer: -1 });

function place(w: Walker, x: number, y: number) {
  [w.x, w.y] = [x, y];
  w.el.style.transform = `translate(${(x - HALF.x).toFixed(1)}px, ${(y - HALF.y).toFixed(1)}px)`;
  const layer = 10 + Math.floor(y / 12);
  if (layer !== w.layer) w.el.style.zIndex = String((w.layer = layer));
}

/** The meadow with its landmarks and sheep, which move wherever the server says. */
function meadow(count: number) {
  const root = h('div.sheep-field', { style: `width:${FIELD.width}px;height:${FIELD.height}px` });
  const landmarks: Record<string, HTMLElement> = {};
  for (const [id, { x, y, label }] of Object.entries(PLACES)) {
    landmarks[id] = h('div.sheep-place', { style: `left:${x}px;top:${y}px` },
      h('div', { html: `<svg viewBox="0 0 200 160" aria-hidden="true">${PLACE_ART[id]}</svg>` }), h('span', {}, label));
    root.append(landmarks[id]);
  }
  const flock = Array.from({ length: count }, (_, i) => {
    const el = h('div.sheep-one', {}, h('div.sheep-body', { html: SHEEP }), h('b.sheep-number', {}, String(i + 1)));
    root.append(el);
    return walker(el);
  });
  const dog = walker(h('div.sheep-dog', { html: DOG }));
  let dogAround = false;
  root.append(dog.el);

  const setFlags = (w: Walker, flags: number) => {
    if (flags === w.flags) return;
    const started = (flag: number) => flags & flag && !(w.flags & flag);
    if (started(FLAG.bleat)) w.el.append(h('div.sheep-baa.display', {}, 'Baa!'));
    if (!(flags & FLAG.bleat)) w.el.querySelector('.sheep-baa')?.remove();
    w.flags = flags;
    w.el.classList.toggle('grazing', Boolean(flags & FLAG.graze));
    w.el.classList.toggle('walking', Boolean(flags & FLAG.walk));
    w.el.classList.toggle('left', Boolean(flags & FLAG.left));
    w.el.classList.toggle('gone', Boolean(flags & FLAG.gone));
    w.el.classList.toggle('innocent', Boolean(flags & FLAG.innocent));
    w.el.classList.toggle('aimed', Boolean(flags & FLAG.aimed));
  };
  const head = (w: Walker, x: number, y: number, now: number) => {
    w.from = w.since ? [w.x, w.y] : [x, y];
    w.to = [x, y];
    w.since = now;
  };

  return {
    root,
    flock,
    landmarks,
    /** Goes to these positions, slowly unless `now` is missing. */
    move(positions: Flock, now?: number) {
      flock.forEach((w, i) => {
        const [x, y, flags] = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
        setFlags(w, flags);
        if (now === undefined) place(w, x, y);
        else head(w, x, y, now);
      });
      const [x, y, direction] = positions.slice(count * 3);
      if (x === undefined || now === undefined) {
        dog.since = 0;
        dogAround = false;
      } else {
        dogAround = true;
        head(dog, x, y, now);
        dog.el.classList.toggle('left', direction < 0);
      }
      dog.el.classList.toggle('show', dogAround);
    },
    draw(now: number) {
      for (const w of dogAround ? [...flock, dog] : flock) {
        if (!w.since || (w.x === w.to[0] && w.y === w.to[1])) continue;
        const t = Math.min(1, (now - w.since) / GLIDE_MS);
        place(w, w.from[0] + (w.to[0] - w.from[0]) * t, w.from[1] + (w.to[1] - w.from[1]) * t);
      }
    },
  };
}

function unmask(state: TvState, w: Walker, id: string, mood: 'happy' | 'sad') {
  const p = byId(state, id);
  w.el.classList.add('unmasked');
  w.el.style.zIndex = String((w.layer = 100 + Math.floor(w.y / 12)));
  w.el.append(h('div.sheep-person', {}, avatar(p, mood), h('b', {}, p.name)));
}

const play: Scene = (root, first) => {
  const d = data(first);
  const field = meadow(d.sheep);
  const news = h('div.sheep-news');
  const fill = h('i');
  const count = h('span');
  root.append(roundTag(`Round ${d.round} of ${d.rounds}`), h('div.sheep-jobs', {}, count, h('div.sheep-track', {}, fill)), news, field.root);
  const clock = timerBadge(root);
  stream.listener = (positions: Flock) => field.move(positions, performance.now());
  const frame = () => {
    if (!root.isConnected) return;
    field.draw(performance.now());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  let caught = 0;
  let told: string | undefined;
  return (state) => {
    const now = data(state);
    clock.set(state.view.timer);
    fill.style.transform = `scaleX(${now.jobsDone / Math.max(1, now.jobs)})`;
    count.textContent = `Secret jobs done: ${now.jobsDone} of ${now.jobs}`;
    field.landmarks.trough.classList.toggle('ringing', now.bell);
    for (; caught < now.caught.length; caught++) {
      const { sheep, player } = now.caught[caught];
      unmask(state, field.flock[sheep], player, 'sad');
    }
    if (now.news === told) return;
    told = now.news;
    news.textContent = told ?? '';
    replay(news, 'fresh');
  };
};

const reveal: Scene = (root, first) => {
  const d = data(first);
  const field = meadow(d.sheep);
  field.move(d.reveal!.flock);
  root.classList.add('sheep-reveal');
  root.append(roundTag(`Round ${d.round} of ${d.rounds}`), h('div.sheep-news', {}, 'There you all are!'), field.root);
  d.reveal!.players.forEach(({ sheep, player }, i) => setTimeout(() => {
    if (root.isConnected) unmask(first, field.flock[sheep], player, 'happy');
  }, 1200 + i * 350));
  if (d.caught.length < 1) confetti(root, 30);
};

export const sheepScenes: Record<string, Scene> = {
  'sheep:intro': introScene('Sneaky Sheep', [
    ['Hide', 'One sheep is you. Your phone shows its number. Walk like the others.'],
    ['Work', 'Finish your secret jobs, such as eating the red flowers.'],
    ['Catch', 'Tag sheep that act like people. Get it wrong, and your own sheep bleats.'],
  ]),
  'sheep:play': play,
  'sheep:reveal': reveal,
  'sheep:scores': scoresScene('Best in the flock'),
  'sheep:final': finalScene,
};

import { HALF_SIZE, halfOf, huntOf, placeOf, trickOf, type PlaceId } from '../../games/smell/content.ts';
import { HEARTS, type SeatView, type SmellFinalTv, type SmellTv, type WhoTv } from '../../games/smell/view.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { bag, CAMP, CREATURE, DINNER, DROOL, hearts, huntArt, placeArt, PLANET, RESCUE_SHIP, stink, STINK_ICON, trickArt } from '../lib/smell.ts';
import { introScene } from './common.ts';
import { put, walk, type Spot } from './pieces.ts';
import { byId, confetti, statusRow, timerBadge, type Scene } from './scenes.ts';
import '../lib/smell.css';
import './smell.css';

const who: Scene = (root, first) => {
  const clock = timerBadge(root);
  const status = statusRow(first);
  status.row.style.setProperty('--n', String(first.players.length));
  const tags = first.players.map((p, i) => ({ id: p.id, el: h('div.smell-answer'), at: i }));
  [...status.row.children].forEach((el, i) => el.append(tags[i].el));
  root.append(h('h2.scene-title.display', {}, 'Who is the creature?'), h('p.smell-sub', {}, 'One of you hunts all the others. Volunteer on your phone.'),
    h('div.smell-host', { html: CREATURE }), status.row);
  return (state) => {
    clock.set(state.view.timer);
    const { answers } = state.view.data as WhoTv;
    status.update(state, answers.filter((a) => a.yes !== undefined).map((a) => a.id));
    for (const { id, el } of tags) {
      const { yes } = answers.find((a) => a.id === id)!;
      el.textContent = yes === undefined ? '' : yes ? 'Hungry!' : 'Not me';
      el.classList.toggle('hungry', !!yes);
    }
  };
};

/** The centre of each place on the map. */
const spotAt = (map: PlaceId[], id: PlaceId): Spot => {
  const i = map.indexOf(id);
  return { x: 125 + (i % HALF_SIZE) * 240, y: (i < HALF_SIZE ? 86 : 484) + [6, -4, 4, -6, 2][i % HALF_SIZE] };
};
const DEN: Spot = { x: 1100, y: 304 };
const HOME = [-1, 1, -2, 2, -3, 3].map((k): Spot => ({ x: 590 + k * 92, y: 312 }));

function spotOf(d: SmellTv, seat: SeatView): Spot {
  const home = !seat.at || d.beat?.kind === 'night';
  if (home) return HOME[d.seats.indexOf(seat)];
  const here = d.seats.filter((s) => s.at === seat.at);
  const { x, y } = spotAt(d.map, seat.at!);
  return { x: x + (here.indexOf(seat) - (here.length - 1) / 2) * Math.min(76, 190 / here.length), y: y + 4 };
}

function track(kind: 'rescue' | 'dinner', label: string, art: string) {
  const count = h('b.display');
  const cells = h('div.smell-cells');
  const marker = h('i.smell-marker', { html: art });
  const el = h('div', { class: `smell-track smell-${kind}` }, h('div.smell-track-name', {}, label, count), h('div.smell-rail', {}, cells, marker));
  let shown = -1;
  return {
    el,
    set(at: number, goal: number) {
      if (shown === at) return;
      if (shown >= 0) replay(el, 'moved');
      shown = at;
      count.textContent = `${at} of ${goal}`;
      replace(cells, ...Array.from({ length: goal }, (_, i) => h('i', { class: i < at ? 'on' : '' })));
      marker.style.left = `${(100 * at) / goal}%`;
      el.classList.toggle('close', goal - at <= 3);
    },
  };
}

const TIPS: [string, string][] = [
  ['Hide', 'Every day, each passenger goes to a secret place. It helps you if the creature is somewhere else.'],
  ['Watch the cards', 'Used places are crossed out on the right. Everybody can see where you can still go.'],
  ['Wash', 'The smelliest passenger leaves a trail. The creature learns if it goes north or south.'],
];

const planet: Scene = (root, first) => {
  const start = first.view.data as SmellTv;
  const clock = timerBadge(root);
  const title = h('div.smell-title');
  const note = h('div.smell-note');
  const rescue = track('rescue', 'Rescue', RESCUE_SHIP);
  const dinner = track('dinner', 'Dinner', DINNER);
  const places = start.map.map((id) => {
    const p = placeOf(id);
    const { x, y } = spotAt(start.map, id);
    return { ...p, el: h('div.smell-place', { style: `left:${x - 115}px;top:${y - 74}px` }, h('div.smell-art', { html: placeArt(p.id) }), h('b', {}, p.name), h('span', {}, p.short)) };
  });
  const halves = { north: h('div.smell-half.north'), south: h('div.smell-half.south') };
  const puddle = h('div.smell-puddle', { html: DROOL });
  const pawns = start.seats.map((s) => {
    const face = avatar(byId(first, s.id));
    return { id: s.id, face, el: h('div.smell-pawn', {}, face) };
  });
  const beast = h('div.smell-beast', {}, h('div.smell-body', { html: CREATURE }));
  const overlay = h('div.smell-overlay');
  const map = h('div.smell-map', {}, h('div.smell-ground', { html: PLANET }), halves.north, halves.south,
    h('div.smell-compass.north.display', {}, 'North'), h('div.smell-compass.south.display', {}, 'South'), h('div.smell-camp', { html: CAMP }),
    ...places.map((p) => p.el), puddle, beast, ...pawns.map((p) => p.el), h('div.smell-dark'), overlay);

  const hunter = byId(first, start.creature);
  const mouth = h('span');
  const height = Math.min(330, Math.floor(716 / start.seats.length));
  const roomy = start.seats.length <= 3;
  const rows = start.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const info = h('div.smell-info');
    const tiles = start.map.map((id) => ({ id, half: halfOf(start.map, id), el: h('div.smell-tile', { html: placeArt(id) }) }));
    const news = h('div.smell-news');
    const el = h('div.smell-seat', { style: `height:${height - 10}px` }, face, h('div.smell-who', {}, h('div.smell-name', {}, p.name), info), h('div.smell-tiles', {}, ...tiles.map((t) => t.el)), news);
    return { id: s.id, face, info, tiles, news, el, shown: '' };
  });
  root.append(title, note, rescue.el, dinner.el, map,
    h('div.smell-hunter', {}, avatar(hunter), h('div', {}, h('small', {}, 'The creature'), h('div.smell-name', {}, hunter.name), mouth)),
    h('div', { class: `smell-seats ${roomy ? 'roomy' : ''}` }, ...rows.map((r) => r.el)));

  let at = new Map<string, Spot>();
  let den = DEN;
  let beat = '';
  const move = (el: HTMLElement, from: Spot | undefined, to: Spot, ms: number) => {
    if (!from) put(el, to);
    else if (from.x !== to.x || from.y !== to.y) void walk(el, [from, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, to], { ms: ms / 2, hop: 24 });
  };

  return (state) => {
    const d = state.view.data as SmellTv;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    title.textContent = d.title;
    title.classList.toggle('long', d.title.length > 40);
    title.classList.toggle('longest', d.title.length > 44);
    note.textContent = d.note;
    rescue.set(d.rescue, d.goals.rescue);
    dinner.set(d.dinner, d.goals.dinner);
    const kind = d.phase === 'show' ? d.beat?.kind : undefined;
    root.dataset.beat = kind ?? d.phase;
    mouth.textContent = d.toothache ? 'Toothache: no hunt card' : d.drools ? 'Hunts and drools' : 'Hunts every day';

    const key = `${d.day} ${d.phase} ${d.beat?.n}`;
    const fresh = key !== beat;
    const live = !!beat;
    beat = key;

    for (const [half, el] of Object.entries(halves)) {
      const trail = d.phase === 'trail' && d.trails.find((t) => t.half === half);
      el.classList.toggle('on', !!trail);
      if (el.dataset.of !== (trail ? 'x' : '')) {
        el.dataset.of = trail ? 'x' : '';
        replace(el, ...(trail ? [18, 50, 82].map((x) => h('i', { style: `left:${x}%`, html: STINK_ICON })) : []));
      }
    }
    for (const p of places) {
      p.el.classList.toggle('acts', kind === 'help' && d.beat!.place === p.id);
      p.el.classList.toggle('hit', kind === 'pounce' && d.beat!.place === p.id);
    }
    const wet = d.drool && spotAt(d.map, d.drool);
    puddle.className = `smell-puddle ${wet && kind !== 'night' ? 'on' : ''}`;
    if (wet) puddle.style.cssText = `left:${wet.x - 95}px;top:${wet.y - 10}px`;

    d.seats.forEach((s, i) => {
      const to = spotOf(d, s);
      move(pawns[i].el, live ? at.get(s.id) : undefined, to, kind === 'mind' ? 900 : 1500);
      at.set(s.id, to);
      const hit = s.fate === 'caught';
      const mood: Mood = kind === 'night' ? 'sad' : hit ? (kind === 'pounce' ? 'panic' : 'sad') : s.fate === 'saved' ? 'happy' : kind === 'sniff' ? 'panic'
        : kind === 'help' && d.beat!.who.includes(s.id) ? 'happy' : 'idle';
      setMood(pawns[i].face, mood);
      pawns[i].el.classList.toggle('ready', d.phase === 'choose' && s.ready);

      const row = rows[i];
      const trail = d.phase === 'trail' && d.trails.find((t) => t.who === s.id);
      row.el.className = `smell-seat ${kind && d.beat!.who.includes(s.id) ? 'now' : ''} ${trail ? 'trailed' : ''} ${hit ? 'caught' : ''} ${d.phase === 'choose' && s.ready ? 'ready' : ''} ${byId(state, s.id).connected ? '' : 'away'}`;
      setMood(row.face, mood);
      const shown = JSON.stringify([s.hearts, s.smell, s.hand, s.used, s.tricks, s.news, trail && trail.half, d.phase === 'choose' && s.ready]);
      if (row.shown === shown) return;
      row.shown = shown;
      replace(row.info, h('div', {}, hearts(s.hearts, HEARTS), stink(s.smell), bag(s.tricks)), h('div.smell-scent', {}, d.phase === 'choose' && s.ready ? 'Has a plan' : s.scent));
      row.news.textContent = s.news ?? '';
      for (const t of row.tiles) {
        const state = s.hand.includes(t.id) ? 'open' : s.used.includes(t.id) ? 'used' : 'unknown';
        t.el.className = `smell-tile ${state} ${trail && trail.half !== t.half ? 'ruled' : ''}`;
      }
    });

    const goal = kind === 'pounce' || kind === 'broken' || kind === 'help' || kind === 'trick' ? d.target : undefined;
    const to = goal ? { x: spotAt(d.map, goal).x, y: spotAt(d.map, goal).y - 32 } : DEN;
    if (fresh && kind === 'sniff' && live) {
      void walk(beast, [den, { x: 640, y: 290 }, { x: 330, y: 304 }, { x: 760, y: 304 }], { ms: 700, hop: 30 });
      den = { x: 760, y: 304 };
    } else if (kind !== 'sniff') {
      move(beast, live ? den : undefined, to, 700);
      den = to;
    }
    beast.classList.toggle('sniffs', kind === 'sniff' || d.phase === 'trail');
    beast.classList.toggle('chomps', kind === 'pounce' && !!d.beat!.who.length);
    if (fresh && live && kind === 'pounce' && d.beat!.who.length) replay(map, 'smell-shake');

    if (!fresh) return;
    if (d.phase === 'creature') {
      replace(overlay, h('div.smell-brief', {}, h('div.smell-portrait', {}, h('div', { html: CREATURE }), avatar(hunter, 'happy')),
        h('div', {}, ...TIPS.map(([name, text]) => h('div.smell-tip', {}, h('b.display', {}, name), h('span', {}, text))))));
    } else if (kind === 'hunt') {
      const { name, does } = huntOf(d.beat!.hunt!);
      replace(overlay, h('div', { class: `smell-card hunt ${d.beat!.off ? 'off' : ''}` }, h('small', {}, 'Hunt card'), h('i', { html: huntArt(d.beat!.hunt!) }), h('b', {}, name), h('span', {}, does),
        d.beat!.off && h('div.smell-taped.display', {}, 'Taped!')));
    } else if (kind === 'trick') {
      const { name, does } = trickOf(d.beat!.trick!);
      replace(overlay, h('div.smell-card', {}, h('small', {}, 'Trick card'), h('i', { html: trickArt(d.beat!.trick!) }), h('b', {}, name), h('span', {}, does)));
    } else replace(overlay);
  };
};

const NIGHT = `<svg viewBox="0 0 1000 680" aria-hidden="true"><rect width="1000" height="680" rx="30" fill="#2a2150"/><circle cx="820" cy="120" r="66" fill="#ffe9b0"/><circle cx="798" cy="104" r="14" fill="#e6cc8a"/><circle cx="840" cy="146" r="9" fill="#e6cc8a"/><circle cx="700" cy="70" r="26" fill="#ff8fb8"/>
  <g fill="#fff6e0"><circle cx="80" cy="70" r="4"/><circle cx="220" cy="40" r="3"/><circle cx="380" cy="90" r="4"/><circle cx="560" cy="50" r="3"/><circle cx="930" cy="250" r="4"/><circle cx="60" cy="280" r="3"/></g>
  <path d="M0 560q200-90 420-50t580-20v160q0 30-30 30H30q-30 0-30-30z" fill="#2c6a5a"/><path d="M0 610q260-50 520-20t480-20v80q0 30-30 30H30q-30 0-30-30z" fill="#143c3a"/></svg>`;
const NAPKIN = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 96V50" stroke="#7a57c4" stroke-width="18" stroke-linecap="round"/><path d="M16 50q10-40 74-42-6 20-2 44-30-10-54 8z" fill="#fff6e0"/><path d="M30 44q20-20 46-24" fill="none" stroke="#f2553d" stroke-width="5"/></svg>`;

const final: Scene = (root, first) => {
  const d = first.view.data as SmellFinalTv;
  const won = d.side === 'passengers';
  const faces = d.passengers.map((id) => avatar(byId(first, id), won ? 'happy' : 'sad'));
  const picture = won
    ? [h('div.smell-leaving', {}, h('div', { html: RESCUE_SHIP }), h('div.smell-windows', {}, ...faces)), h('div.smell-left', {}, h('div', { html: CREATURE }), h('i', { html: NAPKIN }))]
    : [h('div.smell-full', {}, h('div', { html: CREATURE }), h('div.smell-belly', {}, ...faces)), h('div.smell-burp.display', {}, 'Buuurp!')];
  root.append(h('h2.scene-title.display', {}, won ? 'The passengers escape!' : `${byId(first, d.creature).name} wins!`),
    h('p.smell-sub', {}, won ? `Rescued after ${d.days} days. The creature is a little sad.` : `The creature ate everybody in ${d.days} days. It was very full after that.`),
    h('div.smell-picture', {}, h('div', { html: NIGHT }), ...picture),
    h('div.smell-awards', {}, ...d.awards.map((a, i) => h('div.smell-award', { style: `--i:${i}` }, avatar(byId(first, a.id), 'happy'),
      h('div', {}, h('b.display', {}, a.title), h('div.smell-name', {}, byId(first, a.id).name), h('span', {}, a.note))))));
  confetti(root, won ? 60 : 24);
};

export const smellScenes: Record<string, Scene> = {
  'smell:intro': introScene('It Can Smell You', [
    ['Hide', 'Passengers choose a secret place every day. It helps, if nobody eats you there.'],
    ['Hunt', 'One player is the creature. It sees which places you used, and it smells you.'],
    ['Survive', 'Reach the end of the rescue track before the creature reaches the end of its dinner.'],
  ]),
  'smell:who': who,
  'smell:planet': planet,
  'smell:final': final,
};
